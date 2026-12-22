create extension if not exists "pgcrypto";

create table if not exists public.usuarios (
  id             uuid primary key default gen_random_uuid(),
  email          text unique not null,
  password_hash  text not null,
  nombre         text not null default '',
  activo         boolean not null default true,
  created_at     timestamptz not null default now()
);

create table if not exists public.grupos (
  id          uuid primary key default gen_random_uuid(),
  codigo      text unique not null,
  nombre      text not null,
  banca       text,
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.socios (
  id          uuid primary key default gen_random_uuid(),
  codigo      text unique not null,
  nombre      text not null,
  dni         text,
  grupo_id    uuid references public.grupos(id) on delete set null,
  activo_ok   smallint not null default 1 check (activo_ok in (0, 1)),
  created_at  timestamptz not null default now()
);

create table if not exists public.actividades (
  id          uuid primary key default gen_random_uuid(),
  codigo      text unique not null,
  nombre      text not null,
  porbs       numeric(9,4) not null default 0,
  pordv       numeric(9,4) not null default 0,
  porpt       numeric(9,4) not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.socio_actividades (
  id            uuid primary key default gen_random_uuid(),
  socio_id      uuid not null references public.socios(id) on delete cascade,
  actividad_id  uuid not null references public.actividades(id) on delete restrict,
  porbs         numeric(9,4) not null default 0,
  pordv         numeric(9,4) not null default 0,
  porpt         numeric(9,4) not null default 0,
  created_at    timestamptz not null default now(),
  unique (socio_id, actividad_id)
);

create table if not exists public.movimientos (
  id                uuid primary key default gen_random_uuid(),
  socio_id          uuid not null references public.socios(id) on delete cascade,
  semana            text not null,
  idsi              text not null,
  nomsi             text not null default '',
  actividad_id      uuid references public.actividades(id) on delete set null,
  fecha             date not null default current_date,
  ventas_bs         numeric(14,2) not null default 0,
  premios_bs        numeric(14,2) not null default 0,
  porven_bs         numeric(14,2) not null default 0,
  ventas_netas_bs   numeric(14,2) not null default 0,
  porpt_bs          numeric(14,2) not null default 0,
  ventas_usd        numeric(14,2) not null default 0,
  premios_usd       numeric(14,2) not null default 0,
  porven_usd        numeric(14,2) not null default 0,
  ventas_netas_usd  numeric(14,2) not null default 0,
  porpt_usd         numeric(14,2) not null default 0,
  cobrar_bs         numeric(14,2) not null default 0,
  cobrar_usd        numeric(14,2) not null default 0,
  monto             numeric(14,2) not null default 0,
  status            text not null default 'A',
  user_id           uuid references public.usuarios(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (socio_id, semana, idsi)
);

create table if not exists public.facturas (
  id            uuid primary key default gen_random_uuid(),
  socio_id      uuid not null references public.socios(id) on delete restrict,
  numero        text unique not null,
  fecha_emision date not null default current_date,
  monto_total   numeric(14,2) not null default 0,
  estado        text not null default 'ABIERTA',
  created_at    timestamptz not null default now()
);

create index if not exists idx_socios_nombre on public.socios (nombre);
create index if not exists idx_socios_dni on public.socios (dni);
create index if not exists idx_movimientos_semana_idsi on public.movimientos (semana, idsi);
