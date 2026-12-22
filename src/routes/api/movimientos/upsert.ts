import { createFileRoute } from '@tanstack/react-router';
import { requireUser,secureMutation } from '@/lib/auth.server';
import { upsert } from '@/lib/business.server';
import { api } from '@/lib/api.server';
export const Route=createFileRoute('/api/movimientos/upsert')({server:{handlers:{POST:({request})=>api(async()=>{secureMutation(request);const user=await requireUser(request);return upsert(await request.json(),user);})}}});
