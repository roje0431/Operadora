import { Link } from '@tanstack/react-router';
import { Building2, ChevronRight, Layers3, LayoutDashboard, ListChecks, Users } from 'lucide-react';
import { entities,labels,type Entity } from '@/lib/catalog';
const icons = { grupos: Layers3, socios: Users, agencias: Building2, actividades: ListChecks };
export function CatalogNav({active,sidebar=false}:{active?:Entity;sidebar?:boolean}) {
  const linkClass=(selected:boolean)=>`${sidebar?'sidebar-item':'catalog-nav-link'}${selected?' active':''}`;
  return <nav className={sidebar?'workspace-navigation no-print':'catalog-nav no-print'} aria-label={sidebar?'Espacio de trabajo':'Administración'}>
    <Link to="/" className={linkClass(!active)} aria-current={!active?'page':undefined}><LayoutDashboard size={18}/><span>Movimiento semanal</span>{sidebar&&!active&&<ChevronRight size={15}/>}</Link>
    {entities.map(e=>{const Icon=icons[e];return <Link key={e} to="/administracion/$entidad" params={{entidad:e}} className={linkClass(active===e)} aria-current={active===e?'page':undefined}><Icon size={18}/><span>{labels[e]}</span>{sidebar&&active===e&&<ChevronRight size={15}/>}</Link>;})}
  </nav>;
}
