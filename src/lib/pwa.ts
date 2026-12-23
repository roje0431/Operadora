export async function registerPwa(){
  if(!('serviceWorker' in navigator))return;
  const host=window.location.hostname.toLowerCase();
  const preview=window.self!==window.top || /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(host.split('.')[0]??'')&&['.lovable.app','.gpt-eng.com','.gptengineer.run'].some(x=>host.endsWith(x)) || /^project--.+-dev\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host) || ['lovableproject.com','lovableproject-dev.com','beta.lovable.dev'].some(x=>host===x||host.endsWith(`.${x}`));
  if(!import.meta.env.PROD || preview || new URLSearchParams(window.location.search).get('sw')==='off'){
    const registrations=await navigator.serviceWorker.getRegistrations();await Promise.all(registrations.filter(r=>new URL(r.active?.scriptURL??r.waiting?.scriptURL??r.installing?.scriptURL??'https://invalid/').pathname==='/sw.js').map(r=>r.unregister()));return;
  }
  try {
    const response=await fetch('/sw.js',{cache:'no-store'});
    if(!response.ok || !/javascript/.test(response.headers.get('content-type')??''))return;
    await navigator.serviceWorker.register('/sw.js');
  } catch {
    console.warn('La instalación avanzada no está disponible; puedes añadir la app a la pantalla de inicio.');
  }
}
