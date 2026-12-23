import { createFileRoute } from '@tanstack/react-router';
import { requireUser,secureMutation } from '@/lib/auth.server';
import { api } from '@/lib/api.server';
import { assignments,saveAssignment,deleteAssignment } from '@/lib/catalog.server';
export const Route=createFileRoute('/api/asignaciones')({server:{handlers:{
 GET:({request})=>api(async()=>{await requireUser(request);return {rows:await assignments(new URL(request.url).searchParams.get('socio_id')??'')};}),
 POST:({request})=>api(async()=>{secureMutation(request);await requireUser(request);return saveAssignment(await request.json());}),
 DELETE:({request})=>api(async()=>{secureMutation(request);await requireUser(request);return deleteAssignment(new URL(request.url).searchParams.get('id')??'');}),
}}});
