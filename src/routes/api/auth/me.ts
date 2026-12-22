import { createFileRoute } from '@tanstack/react-router';
import { currentUser } from '@/lib/auth.server';
import { api } from '@/lib/api.server';
export const Route=createFileRoute('/api/auth/me')({server:{handlers:{GET:({request})=>api(async()=>({user:await currentUser(request)}))}}});
