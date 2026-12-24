export async function request<T>(path:string,options:RequestInit={}):Promise<T>{
  const response=await fetch(path,{...options,credentials:'same-origin',headers:{'Content-Type':'application/json',...options.headers}});
  if(response.redirected || !response.headers.get('content-type')?.includes('application/json')){
    throw new Error('El despliegue no devolvió una respuesta de la aplicación. Revisa la protección de acceso y las funciones del servidor en Vercel.');
  }
  const data=await response.json() as T & {error?:string};
  if(!response.ok)throw new Error(data.error??'No se pudo completar la solicitud.');
  return data;
}
