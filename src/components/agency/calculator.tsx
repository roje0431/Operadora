import { useState } from 'react';
import { Dialog,DialogContent,DialogTitle,DialogDescription } from '@/components/ui/dialog';
import { calculator } from '@/lib/movement';
export function Calculator({open,onClose}:{open:boolean;onClose:()=>void}){
  const [value,setValue]=useState(''),[error,setError]=useState('');
  const calculate=()=>{try{setValue(String(calculator(value)));setError('');}catch(e){setError(e instanceof Error?e.message:'Operación no válida');}};
  return <Dialog open={open} onOpenChange={v=>!v&&onClose()}><DialogContent className="calculator-modal"><DialogTitle>Calculadora</DialogTitle><DialogDescription>Operaciones rápidas sin salir de tu semana.</DialogDescription><input aria-label="Operación" value={value} onChange={e=>setValue(e.target.value)} onKeyDown={e=>e.key==='Enter'&&calculate()} placeholder="0" inputMode="decimal" className="calculator-display"/>{error&&<p role="alert" className="error-message">{error}</p>}<div className="calculator-keys">{['C','⌫','÷','×','7','8','9','−','4','5','6','+','1','2','3','=','0','.'].map(key=><button key={key} className={key==='='?'primary':''} onClick={()=>{if(key==='C'){setValue('');setError('');}else if(key==='⌫')setValue(v=>v.slice(0,-1));else if(key==='=')calculate();else setValue(v=>v+(key==='−'?'-':key));}}>{key}</button>)}</div></DialogContent></Dialog>;
}
