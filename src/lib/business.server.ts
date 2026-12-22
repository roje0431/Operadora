import { z } from 'zod';
import { batchInput, calculate, SYSTEMS, amountKeys, type User } from './movement';
import { neonQuery, neonExecute, type Statement, type NeonBatchResult } from './neon.server';

const uuidSchema = z.string().uuid();
const weekSchema = z.string().regex(/^(?:[1-9]|[1-4][0-9]|5[0-3])$/);
const systemSchema = z.enum(['1', '2', '3', '4', '5', '6', '7', '8', '9']);

export async function agencies(search: string) {
  const term = `%${search.trim().slice(0, 100)}%`;
  const { rows } = await neonQuery(
    `select s.id, s.codigo, s.nombre, s.dni, s.grupo_id, g.nombre as grupo_nombre
     from public.socios s
     left join public.grupos g on g.id = s.grupo_id
     where s.activo_ok = 1
       and (s.codigo ilike $1 or s.nombre ilike $1 or s.dni ilike $1)
     order by s.nombre, s.id
     limit 100`,
    [term]
  );
  return rows;
}

export async function activities(socio: string) {
  const socioId = socio.trim();
  if (!socioId) return [];
  uuidSchema.parse(socioId);

  const { rows } = await neonQuery(
    `select a.id, a.codigo, a.nombre, sa.porbs, sa.pordv, sa.porpt
     from public.socio_actividades sa
     join public.actividades a on a.id = sa.actividad_id
     join public.socios s on s.id = sa.socio_id
     where sa.socio_id = $1::uuid
       and s.activo_ok = 1
     order by a.nombre, a.id
     limit 100`,
    [socioId]
  );

  return rows.map((r) => ({
    ...r,
    porbs: Number(r['porbs'] ?? 0),
    pordv: Number(r['pordv'] ?? 0),
    porpt: Number(r['porpt'] ?? 0),
  }));
}

export async function movements(week: string, system: string, socio: string | null | undefined) {
  const cleanWeek = week.trim();
  const cleanSystem = system.trim();
  const cleanSocio = socio?.trim() ? socio.trim() : null;

  weekSchema.parse(cleanWeek);
  systemSchema.parse(cleanSystem);
  if (cleanSocio) uuidSchema.parse(cleanSocio);

  const { rows } = await neonQuery(
    `select m.*, s.nombre as agencia_nombre
     from public.movimientos m
     join public.socios s on s.id = m.socio_id
     where m.semana = $1
       and m.idsi = $2
       and ($3::uuid is null or m.socio_id = $3::uuid)
     order by m.created_at, m.id
     limit 500`,
    [cleanWeek, cleanSystem, cleanSocio]
  );

  return rows.map((r) => ({
    ...r,
    ...Object.fromEntries(amountKeys.map((k) => [k, Number(r[k] ?? 0)])),
    monto: Number(r['monto'] ?? 0),
  }));
}

export async function upsert(data: unknown, user: User) {
  const batch = batchInput.parse(data);
  if (batch.rows.length === 0) return { saved: 0 };

  const allSocios = [...new Set(batch.rows.map((r) => r.socio_id))];
  const { rows } = await neonQuery(
    `select sa.socio_id, sa.actividad_id, sa.porbs, sa.pordv, sa.porpt
     from public.socio_actividades sa
     join public.socios s on s.id = sa.socio_id
     where sa.socio_id = any($1::uuid[])
       and s.activo_ok = 1
     limit 20000`,
    [allSocios]
  );

  const activityMap = new Map(
    rows.map((r) => [`${r['socio_id']}:${r['actividad_id']}`, r])
  );

  const colsWithoutMonto = amountKeys.filter((k) => k !== 'monto');
  const insertCols = [
    'socio_id',
    'semana',
    'idsi',
    'nomsi',
    'actividad_id',
    'fecha',
    ...colsWithoutMonto,
    'monto',
    'user_id',
  ];
  const updateCols = [
    'nomsi',
    'actividad_id',
    'fecha',
    ...colsWithoutMonto,
    'monto',
    'user_id',
  ];

  const statements: Statement[] = batch.rows.map((input) => {
    const activity = activityMap.get(`${input.socio_id}:${input.actividad_id}`);
    if (!activity) throw new Error('ACTIVIDAD_INVALIDA');

    const values = calculate(input, Number(activity['porpt'] ?? 0));
    const sysIdx = Number(input.idsi) - 1;
    const nomsi = SYSTEMS[sysIdx] ?? '';

    const params: unknown[] = [
      input.socio_id,
      input.semana,
      input.idsi,
      nomsi,
      input.actividad_id,
      input.fecha,
      ...colsWithoutMonto.map((k) => values[k]),
      input.monto,
      user.id,
    ];

    const placeholders = params.map((_, i) => `$${i + 1}`).join(', ');
    const updateSet = updateCols.map((c) => `${c} = excluded.${c}`).join(', ');

    return {
      query: `insert into public.movimientos (${insertCols.join(', ')})
              values (${placeholders})
              on conflict (socio_id, semana, idsi) do update
              set ${updateSet}, status = 'A', updated_at = now()
              returning id`,
      params,
    };
  });

  const result = await neonExecute<NeonBatchResult>(statements);
  const savedCount = Array.isArray((result as { results?: unknown[] }).results)
    ? (result as { results: unknown[] }).results.length
    : (result as { rows?: unknown[] }).rows?.length ?? 0;

  return { saved: savedCount };
}

export async function remove(id: string) {
  const cleanId = id.trim();
  uuidSchema.parse(cleanId);
  const result = await neonExecute<{ rows?: unknown[]; results?: unknown[] }>(
    'delete from public.movimientos where id = $1::uuid returning id',
    [cleanId]
  );
  const count = Array.isArray(result.rows)
    ? result.rows.length
    : Array.isArray(result.results)
      ? result.results.length
      : 0;
  return { deleted: count > 0 };
}
