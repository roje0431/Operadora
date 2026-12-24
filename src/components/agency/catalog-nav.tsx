import { Link } from '@tanstack/react-router';
import { entities,labels,type Entity } from '@/lib/catalog';
export function CatalogNav({active}:{active?:Entity}) {return <nav className="catalog-nav no-print" aria-label="Administración"><Link to="/">Movimiento semanal</Link>{entities.map(e=><Link key={e} to="/administracion/$entidad" params={{entidad:e}} className={active===e?'active':''}>{labels[e]}</Link>)}</nav>;}
