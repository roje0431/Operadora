import {afterEach,describe,expect,it,vi} from 'vitest';
import {request} from '@/lib/http';
afterEach(()=>vi.unstubAllGlobals());
describe('Respuestas de despliegue',()=>{
 it('explica una página HTML de protección en lugar de fallar al leer JSON',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('<html>login</html>',{headers:{'Content-Type':'text/html'}})));await expect(request('/api/auth/login')).rejects.toThrow('Revisa la protección de acceso');});
 it('conserva el mensaje JSON del servidor',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({error:'La clave de sesiones no está configurada.'},{status:503})));await expect(request('/api/auth/login')).rejects.toThrow('La clave de sesiones no está configurada.');});
});
