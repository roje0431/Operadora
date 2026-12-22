import { getISOWeek, parseISO, subDays } from 'date-fns';
import { z } from 'zod';

export const SYSTEMS = ['Premier Plus', 'Max Play', 'Ventana Activa', 'Maticlot', 'Gato Negro', 'Inmejorable', '1000 Rifas', 'Ruleta Hipica', 'Ruleta'] as const;
export const amountKeys = ['ventas_bs','ventas_usd','porven_bs','porven_usd','premios_bs','premios_usd','ventas_netas_bs','ventas_netas_usd','porpt_bs','porpt_usd','cobrar_bs','cobrar_usd'] as const;
export type AmountKey = typeof amountKeys[number];
export type Amounts = Record<AmountKey, number>;
export type Agency = { id: string; codigo: string; nombre: string; dni: string | null; grupo_id: string | null; grupo_nombre: string | null };
export type Activity = { id: string; codigo: string; nombre: string; porbs: number; pordv: number; porpt: number };
export type User = { id: string; email: string; nombre: string };
export type Movement = Amounts & { id: string; socio_id: string; semana: string; idsi: string; nomsi: string; actividad_id: string; fecha: string; monto: number; status: string; dirty?: boolean; agencia_nombre?: string };
export const blankAmounts = (): Amounts => Object.fromEntries(amountKeys.map(k => [k,0])) as Amounts;
export const round = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
export function calculate(input: Pick<Amounts,'ventas_bs'|'ventas_usd'|'premios_bs'|'premios_usd'|'porven_bs'|'porven_usd'>, percent: number): Amounts {
  const bs = round(input.ventas_bs - input.premios_bs - input.porven_bs);
  const usd = round(input.ventas_usd - input.premios_usd - input.porven_usd);
  const partBs = round(bs * percent / 100), partUsd = round(usd * percent / 100);
  return { ...input, ventas_netas_bs: bs, ventas_netas_usd: usd, porpt_bs: partBs, porpt_usd: partUsd, cobrar_bs: round(bs-partBs), cobrar_usd: round(usd-partUsd) };
}
export function weekForDate(date: string): number {
  const d = parseISO(date);
  return getISOWeek(d.getDay() === 0 ? subDays(d,1) : d);
}
export function total(rows: Amounts[]): Amounts {
  const sums = blankAmounts();
  for (const row of rows) for (const key of amountKeys) sums[key] = round(sums[key] + row[key]);
  return sums;
}
export const money = (value: number) => new Intl.NumberFormat('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(value);
const number = z.number().finite().min(0).max(999999999999.99);
export const movementInput = z.object({
  socio_id:z.uuid(), semana:z.string().regex(/^(?:[1-9]|[1-4][0-9]|5[0-3])$/), idsi:z.enum(['1','2','3','4','5','6','7','8','9']),
  actividad_id:z.uuid(), fecha:z.iso.date(), ventas_bs:number,ventas_usd:number,premios_bs:number,premios_usd:number,
  porven_bs:number,porven_usd:number,monto:number.default(0),
});
export const batchInput = z.object({rows:z.array(movementInput).min(1).max(200)}).superRefine((batch,ctx)=>{
  const keys = new Set<string>();
  batch.rows.forEach((r,i)=>{ const key = `${r.socio_id}/${r.semana}/${r.idsi}`; if(keys.has(key)) ctx.addIssue({code:'custom',path:['rows',i],message:'Solo se admite una fila por agencia, semana y sistema.'}); keys.add(key); });
});
export function calculator(expression: string): number {
  const tokens = expression.replaceAll('×','*').replaceAll('÷','/').match(/(?:\d+(?:\.\d*)?|\.\d+)|[+\-*/]/g);
  if (!tokens || tokens.join('') !== expression.replaceAll('×','*').replaceAll('÷','/').replaceAll(' ','') || tokens.length % 2 === 0) throw new Error('Operación no válida');
  const nums: number[] = [], ops: string[] = [];
  const first = tokens[0]; if (!first) throw new Error('Introduce una operación');
  nums.push(Number(first));
  for(let i=1;i<tokens.length;i+=2){ const op=tokens[i], n=Number(tokens[i+1]); if(!op || !Number.isFinite(n)) throw new Error('Operación no válida'); if(op==='*'||op==='/'){const last=nums.pop()??0; if(op==='/'&&n===0)throw new Error('No se puede dividir entre cero'); nums.push(op==='*'?last*n:last/n);}else{ops.push(op);nums.push(n);} }
  let result=nums[0]??0; ops.forEach((op,i)=>{result+= (op==='+'?1:-1)*(nums[i+1]??0);}); return round(result);
}