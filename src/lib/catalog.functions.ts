import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { entitySchema } from './catalog';
export const catalogPage=createServerFn({method:'GET'})
 .inputValidator(z.object({entity:entitySchema,q:z.string().max(100),after:z.string().max(120)}))
 .handler(async({data})=>{
   const {getRequest}=await import('@tanstack/react-start/server');
   const {currentUser}=await import('./auth.server');
   const user=await currentUser(getRequest());
   if(!user)return {user:null,catalog:{rows:[],next:''},groups:[]};
   const {listCatalog}=await import('./catalog.server');
   const catalog=await listCatalog(data.entity,data.q,data.after);
   return {user,catalog,groups:[]};
 });
