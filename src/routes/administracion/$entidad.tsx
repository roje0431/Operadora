import { createFileRoute,notFound,useRouter } from '@tanstack/react-router';
import { queryOptions,useSuspenseQuery } from '@tanstack/react-query';
import { catalogPage } from '@/lib/catalog.functions';
import { entitySchema,labels } from '@/lib/catalog';
import { CatalogManager } from '@/components/agency/catalog-manager';
import { Login } from '@/components/agency/login';
const options=(entity:unknown,q='',after='')=>queryOptions({queryKey:['catalog-page',entity,q,after],queryFn:()=>catalogPage({data:{entity:entitySchema.parse(entity),q:q.slice(0,100),after:after.slice(0,120)}}),retry:false,staleTime:10000});
export const Route=createFileRoute('/administracion/$entidad')({
 validateSearch:(s:Record<string,unknown>):{q?:string;after?:string}=>({...typeof s['q']==='string'?{q:s['q']}: {},...typeof s['after']==='string'?{after:s['after']}: {}}),
 loaderDeps:({search})=>({q:search.q??'',after:search.after??''}),
 loader:({params,deps,context})=>{if(!entitySchema.safeParse(params.entidad).success)throw notFound();return context.queryClient.ensureQueryData(options(params.entidad,deps.q,deps.after));},
 head:({params})=>{const e=entitySchema.safeParse(params.entidad);const title=`${e.success?labels[e.data]:'Administración'} · Movimiento de Agencia`;const description='Administra grupos, socios, agencias, actividades y sus asignaciones.';return {meta:[{title},{name:'description',content:description},{property:'og:title',content:title},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]};},
 component:CatalogRoute,
 errorComponent:({error})=><CatalogError error={error}/>,
 notFoundComponent:()=> <p className="load-error">Esta sección de administración no existe.</p>,
});
function CatalogError({error}:{error:unknown}) {const router=useRouter();return <div className="load-error"><h1>No se pudo cargar la administración</h1><p>{error instanceof Error?error.message:'Revisa la conexión.'}</p><button className="btn primary" onClick={()=>void router.invalidate()}>Reintentar</button></div>;}
function CatalogRoute() {const {entidad}=Route.useParams();const {q='',after=''}=Route.useSearch();const navigate=Route.useNavigate();const {data}=useSuspenseQuery(options(entidad,q,after));if(!data.user)return <Login/>;return <CatalogManager key={entidad} entity={entitySchema.parse(entidad)} rows={data.catalog.rows} next={data.catalog.next} q={q} after={after} onSearch={q=>void navigate({to:'.',search:q?{q}: {}})} onPage={after=>void navigate({to:'.',search:{...(q?{q}:{}),...(after?{after}: {})}})}/>;}
