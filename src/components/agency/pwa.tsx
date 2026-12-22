import { useEffect,useState } from 'react';
import { Download } from 'lucide-react';
import { registerPwa } from '@/lib/pwa';
type InstallEvent=Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
export function InstallButton(){
  const [prompt,setPrompt]=useState<InstallEvent|null>(null),[ios,setIos]=useState(false),[help,setHelp]=useState(false);
  useEffect(()=>{void registerPwa();setIos(/iPhone|iPad|iPod/.test(navigator.userAgent));const handler=(e:Event)=>{e.preventDefault();setPrompt(e as InstallEvent);};window.addEventListener('beforeinstallprompt',handler);return()=>window.removeEventListener('beforeinstallprompt',handler);},[]);
  if(!prompt&&!ios)return <span className="install-caption">PWA · Mobile first</span>;
  return <><button className="btn ghost" onClick={async()=>{if(prompt){await prompt.prompt();await prompt.userChoice;setPrompt(null);}else setHelp(!help);}}><Download size={16}/>Instalar</button>{help&&<p role="status" className="install-help">En Safari, pulsa Compartir y «Añadir a pantalla de inicio».</p>}</>;
}
