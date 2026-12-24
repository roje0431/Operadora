import { SignJWT,jwtVerify } from 'jose';
import { hash,compare } from 'bcryptjs';
import { z } from 'zod';
import { neonQuery,neonExecute } from './neon.server';
import type { User } from './movement';
export class HttpError extends Error { constructor(public status:number,message:string){super(message);} }
function secret(){const value=process.env['JWT_SECRET'];if(!value)throw new HttpError(503,'La clave de sesiones no está configurada.');return new TextEncoder().encode(value);}
export function secureMutation(request:Request){
  const origin=request.headers.get('origin'); const url=new URL(request.url);
  if(!origin || origin!==url.origin)throw new HttpError(403,'Origen de solicitud no permitido.');
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')throw new HttpError(415,'Se requiere JSON.');
}
export function cookie(request:Request,token:string,expired=false){
  const local=['localhost','127.0.0.1'].includes(new URL(request.url).hostname);
  const preview=new URL(request.url).hostname.includes('preview');
  return `agencia_session=${token}; HttpOnly; Path=/; Max-Age=${expired?0:60*60*24*7}; SameSite=${preview?'None':'Lax'}${local?'':'; Secure'}${preview?'; Partitioned':''}`;
}
export async function currentUser(request:Request):Promise<User|null>{
  const token=request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith('agencia_session='))?.slice('agencia_session='.length);
  if(!token)return null;
  let id:string;
  try{const {payload}=await jwtVerify(token,secret(),{algorithms:['HS256'],issuer:'movimiento-agencia',audience:'agencia-app'});if(!payload.sub)return null;id=payload.sub;}catch{return null;}
  const {rows}=await neonQuery('select id,email,nombre from public.usuarios where id=$1 and activo=true limit 1',[id]); const row=rows[0];
  return row?{id:String(row['id']),email:String(row['email']),nombre:String(row['nombre'])}:null;
}
export async function requireUser(request:Request){const user=await currentUser(request);if(!user)throw new HttpError(401,'Inicia sesión para continuar.');return user;}
const credentials=z.object({email:z.email().max(254).transform(v=>v.toLowerCase().trim()),password:z.string().min(8,'La contraseña debe tener al menos 8 caracteres.').max(72)});
export async function authenticate(request:Request,register:boolean){
  secureMutation(request);const data=credentials.parse(await request.json());
  // Fail before reading/writing users when this deployment cannot issue a session.
  const signingKey=secret();let user:User;
  if(register){
    const passwordHash=await hash(data.password,12);
    const result=await neonExecute('insert into public.usuarios (email,password_hash,nombre) values ($1,$2,$3) on conflict(email) do nothing returning id,email,nombre',[data.email,passwordHash,'']);
    const row=result.rows[0];if(!row)throw new HttpError(409,'Este correo ya está registrado.');
    user={id:String(row['id']),email:String(row['email']),nombre:String(row['nombre'])};
  }else{
    const {rows}=await neonQuery('select id,email,nombre,password_hash,activo from public.usuarios where email=$1 limit 1',[data.email]);const row=rows[0];
    if(!row || !row['activo'] || !await compare(data.password,String(row['password_hash'])))throw new HttpError(401,'Correo o contraseña incorrectos.');
    user={id:String(row['id']),email:String(row['email']),nombre:String(row['nombre'])};
  }
  const token=await new SignJWT({}).setProtectedHeader({alg:'HS256'}).setSubject(user.id).setIssuer('movimiento-agencia').setAudience('agencia-app').setIssuedAt().setExpirationTime('7d').sign(signingKey);
  return Response.json({user},{headers:{'Set-Cookie':cookie(request,token),'Cache-Control':'no-store'}});
}
