import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { expect,it } from 'vitest';
import { clearSignedOutCache } from '@/lib/session-cache';

it('cerrar sesión notifica a la pantalla y elimina los datos privados en caché',()=>{
  const cache=new QueryClient();
  cache.setQueryData(['session'],{id:'test-user'});
  cache.setQueryData(['movements'],[{id:'test-movement'}]);
  cache.setQueryData(['catalog-page','agencias'],{rows:[{id:'test-agency'}]});
  const observer=new QueryObserver(cache,{queryKey:['session'],enabled:false});
  let session:unknown='not-notified';
  const unsubscribe=observer.subscribe(result=>{session=result.data;});
  clearSignedOutCache(cache);
  expect(session).toBeNull();
  expect(cache.getQueryData(['movements'])).toBeUndefined();
  expect(cache.getQueryData(['catalog-page','agencias'])).toBeUndefined();
  unsubscribe();cache.clear();
});