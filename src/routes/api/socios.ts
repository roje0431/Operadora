import { createFileRoute } from '@tanstack/react-router';
import { requireUser } from '@/lib/auth.server';
import { agencies } from '@/lib/business.server';
import { api } from '@/lib/api.server';
export const Route=createFileRoute('/api/socios')({server:{handlers:{GET:({request})=>api(async()=>{await requireUser(request);return {rows:await agencies(new URL(request.url).searchParams.get('q')??'')};})}}});
