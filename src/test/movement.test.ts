import { describe,it,expect } from 'vitest';
import { calculate,round,total,weekForDate,calculator,batchInput } from '@/lib/movement';
describe('Operativa semanal',()=>{
  const input={ventas_bs:1000,ventas_usd:200,premios_bs:200,premios_usd:50,porven_bs:round(1000*10/100),porven_usd:round(200*5/100)};
  it('comisión Bs: ventas × porcentaje',()=>expect(input.porven_bs).toBe(100));
  it('comisión USD: ventas × porcentaje',()=>expect(input.porven_usd).toBe(10));
  it('neto Bs descuenta premios y comisión',()=>expect(calculate(input,20).ventas_netas_bs).toBe(700));
  it('neto USD descuenta premios y comisión',()=>expect(calculate(input,20).ventas_netas_usd).toBe(140));
  it('participación Bs es porcentaje del neto',()=>expect(calculate(input,20).porpt_bs).toBe(140));
  it('participación USD es porcentaje del neto',()=>expect(calculate(input,20).porpt_usd).toBe(28));
  it('cobrar Bs descuenta participación',()=>expect(calculate(input,20).cobrar_bs).toBe(560));
  it('cobrar USD descuenta participación',()=>expect(calculate(input,20).cobrar_usd).toBe(112));
  it('totales incluyen solo filas suministradas',()=>expect(total([calculate(input,20),calculate(input,20)]).cobrar_bs).toBe(1120));
  it('domingo toma semana del sábado anterior',()=>expect(weekForDate('2027-01-03')).toBe(53));
  it('lunes inicia la semana ISO siguiente',()=>expect(weekForDate('2027-01-04')).toBe(1));
  it('calculadora respeta prioridad',()=>expect(calculator('2+3×4')).toBe(14));
  it('calculadora rechaza división por cero',()=>expect(()=>calculator('7/0')).toThrow());
  it('lote rechaza claves repetidas',()=>{const row={socio_id:'00000000-0000-4000-8000-000000000001',actividad_id:'00000000-0000-4000-8000-000000000002',semana:'1',idsi:'1',fecha:'2027-01-04',monto:0,...input};expect(batchInput.safeParse({rows:[row,row]}).success).toBe(false);});
});