import type { QueryClient } from '@tanstack/react-query';

export function clearSignedOutCache(cache: QueryClient) {
  // Keep the active session observer so the page immediately renders Login.
  cache.setQueryData(['session'], null);
  cache.removeQueries({ predicate: query => query.queryKey[0] !== 'session' });
}