import { z } from 'zod';
import { batchInput,calculate,SYSTEMS,amountKeys,type Movement,type User } from './movement';
import { neonQuery,neonExecute,type Statement,type NeonBatchResult } from './neon.server';
export async function agencies(search: string) {
  const {rows}=await neonQuery('select s.id,s.codigo,s.nombre,s.dni,s.grupo_id,g.nombre as grupo_nombre from public.socios s left join public.grupos g on g.id=s.grupo_id where s.activo_ok=1 and (s.codigo ilike $1 or s.nombre ilike $1 or s.dni ilike $1) order by s.nombre,s.id limit 100',[`%${search.slice(0,100)}%`]);
  return rows;
}
export async function activities(socio: string) {
  z.uuid().parse(socio);
  const {rows}=await neonQuery('select a.id,a.codigo,a.nombre,sa.porbs,sa.pordv,sa.porpt from public.socio_actividades sa join public.actividades a on a.id=sa.actividad_id join public.socios s on s.id=sa.socio_id where sa.socio_id=$1 and s.activo_ok=1 order by a.nombre,a.id limit 100',[socio]);
  return rows.map(r=>({...r,porbs:Number(r['porbs']),pordv:Number(r['pordv']),porpt:Number(r['porpt'])}));
}
export async function movements(week:string,system:string,socio:string|null) {
  z.string().regex(/^(?:[1-9]|[1-4][0-9]|5[0-3])$/).parse(week); z.enum(['1','2','3','4','5','6','7','8','9']).parse(system); if(socio)z.uuid().parse(socio);
  const {rows}=await neonQuery('select m.*,s.nombre as agencia_nombre from public.movimientos m join public.socios s on s.id=m.socio_id where m.semana=$1 and m.idsi=$2 and ($3::uuid is null or m.socio_id=$3) order by m.created_at,m.id limit 500',[week,system,socio]);
  return rows.map(r=>({...r,...Object.fromEntries(amountKeys.map(k=>[k,Number(r[k])])),monto:Number(r['monto'])}));
}
export async function upsert(data:unknown,user:User) {
  const batch=batchInput.parse(data);
  const allSocios=[...new Set(batch.rows.map(r=>r.socio_id))];
  const {rows}=await neonQuery('select sa.socio_id,sa.actividad_id,sa.porbs,sa.pordv,sa.porpt from public.socio_actividades sa join public.socios s on s.id=sa.socio_id where sa.socio_id=any($1::uuid[]) and s.activo_ok=1 limit 20000',[allSocios]);
  const statements:Statement[]=[];
  for(const input of batch.rows){
    const activity=rows.find(r=>r['socio_id']===input.socio_id&&r['actividad_id']===input.actividad_id);
    if(!activity)throw new Error('ACTIVIDAD_INVALIDA');
    const values=calculate(input,Number(activity['porpt']));
    const columns=[...amountKeys];
    const params:unknown[]=[input.socio_id,input.semana,input.idsi,SYSTEMS[Number(input.idsi)-1]??'',input.actividad_id,input.fecha,...columns.map(k=>values[k]),input.monto,user.id];
    const fixed=['socio_id','semana','idsi','nomsi','actividad_id','fecha',...columns,'monto','user_id'];
    const update=['nomsi','actividad_id','fecha',...columns,'monto','user_id'].map(c=>`${c}=excluded.${c}`).join(',');
    statements.push({query:`insert into public.movimientos (${fixed.join(',')}) values (${params.map((_,i)=>`$${i+1}`).join(',')}) on conflict (socio_id,semana,idsi) do update set ${update},status='A',updated_at=now() returning id`,params});
  }
  const result=await neonExecute<NeonBatchResult>(statements);
  return {saved:result.results.length};
}
export async function remove(id:string){z.uuid().parse(id);const result=await neonExecute('delete from public.movimientos where id=$1 returning id',[id]);return {deleted:result.rows.length>0};}
