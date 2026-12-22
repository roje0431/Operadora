import { createFileRoute } from '@tanstack/react-router';
import { queryOptions,useSuspenseQuery } from '@tanstack/react-query';
import { getSessionUser } from '@/lib/session.functions';
import { weekForDate } from '@/lib/movement';
import { Login } from '@/components/agency/login';
import { Dashboard } from '@/components/agency/dashboard';
const sessionOptions=()=>queryOptions({queryKey:['session'],queryFn:()=>getSessionUser(),staleTime:60000,retry:false});
export const Route=createFileRoute('/')({
  validateSearch:(s:Record<string,unknown>):{semana?:number;sistema?:number}=>({...(Number(s['semana'])?{semana:Math.min(53,Math.max(1,Number(s['semana'])))}:{}),...(Number(s['sistema'])?{sistema:Math.min(9,Math.max(1,Number(s['sistema'])))}:{})}),
  loader:({context})=>context.queryClient.ensureQueryData(sessionOptions()),
  head:()=>({meta:[{title:'Movimiento de Agencia (Semana)'},{name:'description',content:'Control semanal de agencias: ventas, premios, comisiones y participación en bolívares y dólares.'},{property:'og:title',content:'Movimiento de Agencia (Semana)'},{property:'og:description',content:'Tu operación semanal en un solo lugar. Nueve sistemas, dos monedas y control preciso.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component:Index,
  errorComponent:({error})=><div className="load-error"><h1>No se pudo abrir tu espacio de trabajo</h1><p>{error instanceof Error?error.message:'Revisa la conexión e intenta de nuevo.'}</p><button className="btn primary" onClick={()=>window.location.reload()}>Reintentar</button></div>,
  notFoundComponent:()=> <div>Esta página no existe.</div>,
});
function Index(){const {data:user}=useSuspenseQuery(sessionOptions());const search=Route.useSearch();return user?<Dashboard user={user} week={search.semana??weekForDate(new Date().toLocaleDateString('en-CA'))} system={search.sistema??1}/>:<Login/>;}
