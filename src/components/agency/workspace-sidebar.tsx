import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { CalendarDays, ChartNoAxesCombined } from 'lucide-react';
import type { Entity } from '@/lib/catalog';
import { CatalogNav } from './catalog-nav';

export function WorkspaceSidebar({active,children}:{active?:Entity;children?:ReactNode}) {
  return <aside className="sidebar no-print">
    <Link to="/" className="wordmark"><span className="brand-symbol"><ChartNoAxesCombined size={22}/></span>agencia<span className="wordmark-dot">.</span></Link>
    <div className="sidebar-label">ESPACIO DE TRABAJO</div>
    <CatalogNav {...(active?{active}:{})} sidebar/>
    <div className="sidebar-note"><div className="note-icon"><CalendarDays size={22}/></div><strong>Cada semana cuenta.</strong><p>Tus operaciones organizadas, tus números claros.</p><span>9 sistemas · 2 monedas</span></div>
    {children}
  </aside>;
}