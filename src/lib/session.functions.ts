import { createServerFn } from '@tanstack/react-start';
export const getSessionUser=createServerFn({method:'GET'}).handler(async()=>{
  const {getRequest}=await import('@tanstack/react-start/server');
  const {currentUser}=await import('./auth.server');
  return currentUser(getRequest());
});
