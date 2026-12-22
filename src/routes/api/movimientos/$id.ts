import { createFileRoute } from '@tanstack/react-router';
import { requireUser,secureMutation } from '@/lib/auth.server';
import { remove } from '@/lib/business.server';
import { api } from '@/lib/api.server';
export const Route=createFileRoute('/api/movimientos/$id')({server:{handlers:{DELETE:({request,params})=>api(async()=>{secureMutation(request);await requireUser(request);return remove(params.id);})}}});
