import { createFileRoute } from '@tanstack/react-router';
import { cookie,secureMutation } from '@/lib/auth.server';
import { api } from '@/lib/api.server';
export const Route=createFileRoute('/api/auth/logout')({server:{handlers:{POST:({request})=>api(async()=>{secureMutation(request);return Response.json({ok:true},{headers:{'Set-Cookie':cookie(request,'',true),'Cache-Control':'no-store'}});})}}});
