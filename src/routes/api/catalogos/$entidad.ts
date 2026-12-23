import { createFileRoute } from '@tanstack/react-router';
import { requireUser,secureMutation } from '@/lib/auth.server';
import { api } from '@/lib/api.server';
import { entitySchema } from '@/lib/catalog';
import { listCatalog,saveCatalog,deleteCatalog } from '@/lib/catalog.server';
export const Route=createFileRoute('/api/catalogos/$entidad')({server:{handlers:{
 GET:({request,params})=>api(async()=>{await requireUser(request);const url=new URL(request.url);return listCatalog(entitySchema.parse(params.entidad),url.searchParams.get('q')??'',url.searchParams.get('after')??'');}),
 POST:({request,params})=>api(async()=>{secureMutation(request);await requireUser(request);return saveCatalog(entitySchema.parse(params.entidad),await request.json());}),
 PUT:({request,params})=>api(async()=>{secureMutation(request);await requireUser(request);const id=new URL(request.url).searchParams.get('id')??'';if(!id)throw new Error('ID requerido');return saveCatalog(entitySchema.parse(params.entidad),await request.json(),id);}),
 DELETE:({request,params})=>api(async()=>{secureMutation(request);await requireUser(request);return deleteCatalog(entitySchema.parse(params.entidad),new URL(request.url).searchParams.get('id')??'');}),
}}});
