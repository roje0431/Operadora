import { createFileRoute } from '@tanstack/react-router';
import { requireUser } from '@/lib/auth.server';
import { movements } from '@/lib/business.server';
import { api } from '@/lib/api.server';
export const Route=createFileRoute('/api/movimientos/')({server:{handlers:{GET:({request})=>api(async()=>{await requireUser(request);const q=new URL(request.url).searchParams;return {rows:await movements(q.get('semana')??'',q.get('idsi')??'',q.get('socio_id'))};})}}});
