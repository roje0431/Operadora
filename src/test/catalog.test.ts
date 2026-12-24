// @vitest-environment node
import { beforeEach,describe,expect,it,vi } from 'vitest';
const db=vi.hoisted(()=>({neonQuery:vi.fn(),neonExecute:vi.fn()}));
vi.mock('@/lib/neon.server',()=>db);
import { deleteCatalog,saveAssignment,saveCatalog } from '@/lib/catalog.server';
const agency='00000000-0000-4000-8000-000000000001';
const activity='00000000-0000-4000-8000-000000000002';
beforeEach(()=>vi.clearAllMocks());
describe('Reglas de administración',()=>{
 it('agencias y socios escriben en la misma tabla',async()=>{
  db.neonExecute.mockResolvedValue({rows:[{id:agency}]});
  const input={codigo:'TEST',nombre:'Prueba',dni:null,grupo_id:null,activo_ok:1};
  await saveCatalog('agencias',input);await saveCatalog('socios',input);
  expect(db.neonExecute.mock.calls[0]?.[0]).toBe(db.neonExecute.mock.calls[1]?.[0]);
  expect(db.neonExecute.mock.calls[0]?.[0]).toContain('insert into public.socios');
 });
 it.each(['grupos','socios','agencias','actividades'] as const)('no elimina %s con referencias',async entity=>{
  db.neonExecute.mockResolvedValue({rows:[]});
  await expect(deleteCatalog(entity,agency)).rejects.toThrow('no se borrará su historial');
  const [sql,params]=db.neonExecute.mock.calls[0]??[];
  expect(sql).toContain('and not (exists(');expect(sql).not.toContain('cascade');expect(params).toEqual([agency]);
 });
 it('las asignaciones requieren una agencia activa y conservan porcentajes suministrados',async()=>{
  db.neonExecute.mockResolvedValue({rows:[]});
  await expect(saveAssignment({socio_id:agency,actividad_id:activity,porbs:10,pordv:5,porpt:20})).rejects.toThrow('Selecciona una agencia activa');
  const [sql,params]=db.neonExecute.mock.calls[0]??[];
  expect(sql).toContain('s.activo_ok=1');expect(params).toEqual([agency,activity,10,5,20]);
 });
});