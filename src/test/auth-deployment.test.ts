// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hash } from 'bcryptjs';
import { jwtVerify } from 'jose';
const db=vi.hoisted(()=>({neonQuery:vi.fn(),neonExecute:vi.fn()}));
vi.mock('@/lib/neon.server',async importOriginal=>({...await importOriginal<typeof import('@/lib/neon.server')>(),...db}));
import { authenticate,currentUser,secureMutation } from '@/lib/auth.server';
import { api } from '@/lib/api.server';
const fixtureKey='test-only-session-key-not-a-deployment-credential';
const id='00000000-0000-4000-8000-000000000001';
const loginRequest=()=>new Request('https://agency.example/api/auth/login',{method:'POST',headers:{Origin:'https://agency.example','Content-Type':'application/json'},body:JSON.stringify({email:'operator@example.invalid',password:'test-only-password'})});
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('JWT_SECRET',fixtureKey);});
afterEach(()=>vi.unstubAllEnvs());
describe('Sesiones en despliegues',()=>{
 it('inicia sesión con contraseña válida y conserva una sesión HttpOnly verificable',async()=>{
  db.neonQuery.mockResolvedValue({rows:[{id,email:'operator@example.invalid',nombre:'Operador de prueba',activo:true,password_hash:await hash('test-only-password',4)}]});
  const response=await authenticate(loginRequest(),false);
  expect(response.status).toBe(200);
  const cookie=response.headers.get('set-cookie')??'';
  expect(cookie).toContain('; HttpOnly;');expect(cookie).toContain('; Secure');expect(cookie).toContain('; SameSite=Lax');
  const token=cookie.split(';')[0]?.slice('agencia_session='.length)??'';
  const {payload}=await jwtVerify(token,new TextEncoder().encode(fixtureKey),{issuer:'movimiento-agencia',audience:'agencia-app'});
  expect(payload.sub).toBe(id);
  expect(await currentUser(new Request('https://agency.example/api/auth/me',{headers:{cookie:cookie.split(';')[0]??''}}))).toEqual({id,email:'operator@example.invalid',nombre:'Operador de prueba'});
 });
 it('sin JWT_SECRET informa configuración incompleta antes de consultar o crear usuarios',async()=>{
  vi.stubEnv('JWT_SECRET','');
  const response=await api(()=>authenticate(loginRequest(),false));
  expect(response.status).toBe(503);expect(await response.json()).toEqual({error:'La clave de sesiones no está configurada.'});
  expect(db.neonQuery).not.toHaveBeenCalled();expect(db.neonExecute).not.toHaveBeenCalled();
 });
 it('no acepta una contraseña incorrecta',async()=>{
  db.neonQuery.mockResolvedValue({rows:[{id,email:'operator@example.invalid',nombre:'',activo:true,password_hash:await hash('different-test-password',4)}]});
  const response=await api(()=>authenticate(loginRequest(),false));expect(response.status).toBe(401);expect(response.headers.has('set-cookie')).toBe(false);
 });
 it('rechaza escrituras de otro origen',()=>{
  expect(()=>secureMutation(new Request('https://agency.example/api/auth/login',{method:'POST',headers:{Origin:'https://other.example','Content-Type':'application/json'}}))).toThrow('Origen de solicitud no permitido.');
 });
 it('sin cookie no lee datos de usuarios',async()=>{
  expect(await currentUser(new Request('https://agency.example/api/auth/me'))).toBeNull();expect(db.neonQuery).not.toHaveBeenCalled();
 });
});
