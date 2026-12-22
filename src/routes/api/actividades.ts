import { createFileRoute } from '@tanstack/react-router';
import { requireUser } from '@/lib/auth.server';
import { activities } from '@/lib/business.server';
import { api } from '@/lib/api.server';
export const Route=createFileRoute('/api/actividades')({server:{handlers:{GET:({request})=>api(async()=>{await requireUser(request);return {rows:await activities(new URL(request.url).searchParams.get('socio_id')??'')};})}}});
