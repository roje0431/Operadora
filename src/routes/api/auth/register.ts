import { createFileRoute } from '@tanstack/react-router';
import { authenticate } from '@/lib/auth.server';
import { api } from '@/lib/api.server';
export const Route=createFileRoute('/api/auth/register')({server:{handlers:{POST:({request})=>api(()=>authenticate(request,true))}}});
