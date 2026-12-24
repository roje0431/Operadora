import {afterEach,describe,expect,it,vi} from 'vitest';
import {registerPwa} from '@/lib/pwa';
function setup(host:string,prod:boolean){
 const unregister=vi.fn().mockResolvedValue(true),register=vi.fn().mockResolvedValue({});
 const self={};vi.stubGlobal('window',{self,top:self,location:{hostname:host,search:''}});
 vi.stubGlobal('navigator',{serviceWorker:{register,getRegistrations:vi.fn().mockResolvedValue([{active:{scriptURL:`https://${host}/sw.js`},unregister}])}});
 vi.stubEnv('PROD',prod);return {unregister,register};
}
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
describe('Registro seguro de PWA',()=>{
 it('en desarrollo retira el worker anterior sin registrar otro',async()=>{const s=setup('localhost',false);await registerPwa();expect(s.unregister).toHaveBeenCalledOnce();expect(s.register).not.toHaveBeenCalled();});
 it('en previews de Lovable tampoco registra en modo producción',async()=>{const s=setup('id-preview--example.lovable.app',true);await registerPwa();expect(s.unregister).toHaveBeenCalledOnce();expect(s.register).not.toHaveBeenCalled();});
 it('si sw.js devuelve 404 no intenta registrarlo',async()=>{const s=setup('agency.example',true);vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('',{status:404})));await registerPwa();expect(s.register).not.toHaveBeenCalled();});
 it('si la protección devuelve HTML no intenta registrarlo',async()=>{const s=setup('agency.example',true);vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('<html></html>',{headers:{'Content-Type':'text/html'}})));await registerPwa();expect(s.register).not.toHaveBeenCalled();});
 it('registra únicamente un worker JavaScript servido correctamente',async()=>{const s=setup('agency.example',true);vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('',{headers:{'Content-Type':'application/javascript'}})));await registerPwa();expect(s.register).toHaveBeenCalledWith('/sw.js');});
});
