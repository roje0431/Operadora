import { useEffect,useState } from 'react';
import { useMutation,useQueryClient } from '@tanstack/react-query';
import { ArrowRight,ArrowUpRight,Check,Eye,EyeOff,LockKeyhole,ShieldCheck,ChartNoAxesCombined } from 'lucide-react';
import { request } from '@/lib/http';
import type { User } from '@/lib/movement';
import { InstallButton } from './pwa';
export function Login(){
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  const [register,setRegister]=useState(false),[show,setShow]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState('');
  const query=useQueryClient();
  const login=useMutation({mutationFn:()=>request<{user:User}>(`/api/auth/${register?'register':'login'}`,{method:'POST',body:JSON.stringify({email,password})}),onSuccess:data=>query.setQueryData(['session'],data.user)});
  return <div className="login-shell">
    <aside className="login-story">
      <a href="/" className="wordmark"><span className="brand-symbol"><ChartNoAxesCombined size={23}/></span> agencia<span className="wordmark-dot">.</span></a>
      <div className="story-content"><span className="eyebrow"><span className="live-dot"/> CONTROL SEMANAL DE AGENCIAS</span><h1>Todo tu movimiento.<br/><span>En un solo lugar.</span></h1><p>Una semana clara, de principio a fin. Gestiona tus ventas, premios y participación con la precisión que tu agencia necesita.</p>
      <div className="story-ledger"><div className="ledger-title"><span>UNA OPERACIÓN MÁS SIMPLE</span><ArrowUpRight size={20}/></div><div className="ledger-row"><span>01</span><div><strong>Captura sin complicaciones</strong><p>Bolívares y dólares, lado a lado.</p></div><Check size={18}/></div><div className="ledger-row"><span>02</span><div><strong>Cálculos que te acompañan</strong><p>Comisiones y participación en tiempo real.</p></div><Check size={18}/></div><div className="ledger-row"><span>03</span><div><strong>Tu semana, siempre al día</strong><p>Nueve sistemas. Un mismo control.</p></div><Check size={18}/></div></div>
      </div><div className="story-footer"><span>MOVIMIENTO DE AGENCIA (SEMANA)</span><span>Hecho para llevar el control.</span></div>
    </aside>
    <main className="login-panel"><div className="login-top"><span>Tu espacio de trabajo</span><InstallButton/></div><div className="login-form-wrap"><div className="login-icon"><LockKeyhole size={25}/></div><span className="eyebrow">BIENVENIDO A AGENCIA</span><h2>{register?'Crea tu cuenta':'Qué bueno verte de nuevo.'}</h2><p>{register?'Comienza a gestionar tus movimientos semanales.':'Inicia sesión para continuar con tu semana.'}</p>
    <form data-testid={ready?'login-ready':undefined} onSubmit={e=>{e.preventDefault();login.mutate();}}>
      <label>Correo electrónico<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@agencia.com"/></label>
      <label>Contraseña<div className="password-field"><input type={show?'text':'password'} required minLength={8} maxLength={72} autoComplete={register?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Introduce tu contraseña"/><button type="button" aria-label={show?'Ocultar contraseña':'Mostrar contraseña'} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
      {login.error&&<div role="alert" className="error-message">{login.error.message}</div>}
      <button className="btn primary login-submit" disabled={!ready||login.isPending}>{login.isPending?'Conectando…':register?'Crear cuenta':'Iniciar sesión'}<ArrowRight size={18}/></button>
    </form><div className="register-prompt">{register?'¿Ya tienes una cuenta?':'¿Aún no tienes una cuenta?'} <button onClick={()=>{setRegister(!register);login.reset();}}>{register?'Inicia sesión':'Regístrate'}</button></div><div className="login-security"><ShieldCheck size={17}/><span>Acceso seguro. Tus datos permanecen protegidos.</span></div></div><div className="login-bottom"><span>Un control preciso empieza aquí.</span><span>© {new Date().getFullYear()} Agencia</span></div></main>
  </div>;
}
