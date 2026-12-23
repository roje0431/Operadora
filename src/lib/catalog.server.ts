import { z } from 'zod';
import { neonQuery, neonExecute } from './neon.server';
import { HttpError } from './auth.server';
import { entitySchema,groupInput,partnerInput,activityInput,assignmentInput,type Entity,type CatalogRow,type Assignment } from './catalog';
const idSchema = z.uuid();
export async function listCatalog(entity:Entity,q='',after='') {
  entitySchema.parse(entity);
  const term=`%${q.trim().slice(0,100)}%`;
  const table=entity==='agencias'?'socios':entity;
  const fields=table==='socios'?'s.id,s.codigo,s.nombre,s.dni,s.grupo_id,s.activo_ok,g.nombre as grupo_nombre':table==='grupos'?'s.id,s.codigo,s.nombre,s.banca,s.activo':'s.id,s.codigo,s.nombre,s.porbs,s.pordv,s.porpt';
  const {rows}=await neonQuery(`select ${fields} from public.${table} s ${table==='socios'?'left join public.grupos g on g.id=s.grupo_id':''} where (s.codigo ilike $1 or s.nombre ilike $1) and ($2='' or s.codigo > $2) order by s.codigo limit 101`,[term,after]);
  return {rows:rows.slice(0,100).map(r=>({...r,...(table==='actividades'?{porbs:Number(r['porbs']),pordv:Number(r['pordv']),porpt:Number(r['porpt'])}:{} )})) as CatalogRow[],next:rows.length>100?String(rows[99]?.['codigo']??''):''};
}
export async function saveCatalog(entity:Entity,data:unknown,id?:string) {
  entitySchema.parse(entity); if(id)idSchema.parse(id);
  const table=entity==='agencias'?'socios':entity;
  const parsed=table==='grupos'?groupInput.parse(data):table==='socios'?partnerInput.parse(data):activityInput.parse(data);
  const columns=Object.keys(parsed),values=Object.values(parsed);
  const placeholders=values.map((_,i)=>`$${i+1}`);
  const query=id?`update public.${table} set ${columns.map((c,i)=>`${c}=${placeholders[i]}`).join(',')} where id=$${values.length+1}::uuid returning id`:`insert into public.${table} (${columns.join(',')}) values (${placeholders.join(',')}) returning id`;
  const result=await neonExecute(query,id?[...values,id]:values);
  if(!result.rows.length)throw new HttpError(404,'El registro ya no existe.');
  return {id:String(result.rows[0]?.['id'])};
}
export async function deleteCatalog(entity:Entity,id:string) {
  entitySchema.parse(entity);idSchema.parse(id);
  const table=entity==='agencias'?'socios':entity;
  // Reference checks are inside the DELETE statement so related data is never cascaded away.
  const blocked=table==='grupos'?'exists(select 1 from public.socios where grupo_id=$1::uuid)':table==='socios'?'exists(select 1 from public.movimientos where socio_id=$1::uuid) or exists(select 1 from public.facturas where socio_id=$1::uuid) or exists(select 1 from public.socio_actividades where socio_id=$1::uuid)':'exists(select 1 from public.socio_actividades where actividad_id=$1::uuid) or exists(select 1 from public.movimientos where actividad_id=$1::uuid)';
  const {rows}=await neonExecute(`delete from public.${table} where id=$1::uuid and not (${blocked}) returning id`,[id]);
  if(!rows.length)throw new HttpError(409,'No se eliminó: el registro no existe o tiene relaciones. Retira sus asignaciones o desactívalo; no se borrará su historial.');
  return {deleted:true};
}
export async function assignments(socio:string):Promise<Assignment[]> {
  idSchema.parse(socio);
  const {rows}=await neonQuery('select sa.id,sa.socio_id,sa.actividad_id,a.codigo,a.nombre,sa.porbs,sa.pordv,sa.porpt from public.socio_actividades sa join public.actividades a on a.id=sa.actividad_id where sa.socio_id=$1::uuid order by a.nombre limit 500',[socio]);
  return rows.map(r=>({...r,porbs:Number(r['porbs']),pordv:Number(r['pordv']),porpt:Number(r['porpt'])})) as Assignment[];
}
export async function saveAssignment(data:unknown) {
  const d=assignmentInput.parse(data);
  const {rows}=await neonExecute(`insert into public.socio_actividades (socio_id,actividad_id,porbs,pordv,porpt) select s.id,a.id,$3,$4,$5 from public.socios s join public.actividades a on a.id=$2::uuid where s.id=$1::uuid and s.activo_ok=1 on conflict(socio_id,actividad_id) do update set porbs=excluded.porbs,pordv=excluded.pordv,porpt=excluded.porpt returning id`,[d.socio_id,d.actividad_id,d.porbs,d.pordv,d.porpt]);
  if(!rows.length)throw new HttpError(400,'Selecciona una agencia activa y una actividad existente.');
  return {saved:true};
}
export async function deleteAssignment(id:string) {
  idSchema.parse(id);
  const {rows}=await neonExecute('delete from public.socio_actividades where id=$1::uuid returning id',[id]);
  if(!rows.length)throw new HttpError(404,'La asignación ya no existe.');
  return {deleted:true};
}
