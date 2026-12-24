const GATEWAY_URL = 'https://connector-gateway.lovable.dev/neon';

function gatewayHeaders(): Record<string, string> {
  const LOVABLE_API_KEY = process.env['LOVABLE_API_KEY'];
  const NEON_API_KEY = process.env['NEON_API_KEY'];
  if (!LOVABLE_API_KEY || !NEON_API_KEY) {
    throw Object.assign(new Error('Missing connector configuration'), {
      kind: 'configuration' as const,
    });
  }
  return {
    Authorization: `Bearer ${LOVABLE_API_KEY}`,
    'X-Connection-Api-Key': NEON_API_KEY,
    'Content-Type': 'application/json',
  };
}

export type Statement = { query: string; params?: unknown[] };
export type NeonResult = {
  rows: Record<string, unknown>[];
  fields: { name: string; dataTypeID: number }[];
  rowCount: number | null;
  command: string;
};
export type NeonBatchResult = { results: NeonResult[] };
type NeonResponse = {
  status: number;
  retryAfter: string | null;
  text: string;
  json: any;
  elapsedMs: number;
};
type NeonErrorKind =
  | 'configuration'
  | 'stale_connection'
  | 'endpoint_blocked'
  | 'maybe_committed'
  | 'too_large'
  | 'rate_limited'
  | 'unavailable'
  | 'input'
  | 'statement'
  | 'rejected';
type NeonError = Error & {
  status: number;
  code?: string;
  body: string;
  kind: NeonErrorKind;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const toBody = (q: string | Statement[], params: unknown[]) =>
  typeof q === 'string' ? { query: q, params } : { queries: q };

// En Vercel: si existe DATABASE_URL, se conecta directo al endpoint HTTP de Neon
// (el mismo que usa @neondatabase/serverless). Si no, usa el conector de Lovable.
function sqlTarget(): { url: string; headers: Record<string, string> } {
  const databaseUrl = process.env['DATABASE_URL'];
  if (databaseUrl) {
    let host: string;
    try {
      host = new URL(databaseUrl).hostname;
    } catch {
      throw Object.assign(new Error('Invalid DATABASE_URL'), { kind: 'configuration' as const });
    }
    return {
      url: `https://${host.replace(/^[^.]+\./, 'api.')}/sql`,
      headers: { 'Neon-Connection-String': databaseUrl, 'Content-Type': 'application/json' },
    };
  }
  return { url: `${GATEWAY_URL}/sql`, headers: gatewayHeaders() };
}

async function neonFetch(
  body: unknown,
  headers: Record<string, string>,
  signal?: AbortSignal,
): Promise<NeonResponse> {
  const target = sqlTarget();
  const base = target.headers;
  const started = Date.now();
  try {
    const res = await fetch(target.url, {
      method: 'POST',
      headers: { ...base, ...headers },
      body: JSON.stringify(body),
      ...(signal ? { signal } : {}),
    });
    const text = await res.text();
    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      json = {};
    }
    return {
      status: res.status,
      retryAfter: res.headers.get('Retry-After'),
      text,
      json,
      elapsedMs: Date.now() - started,
    };
  } catch (err: any) {
    return {
      status: 0,
      retryAfter: null,
      text: '',
      json: { message: String(err?.name ?? err) },
      elapsedMs: Date.now() - started,
    };
  }
}

const isStale = (json: any) =>
  json?.code === '28P01' ||
  json?.code === '28000' ||
  /^(password authentication failed|Control plane request failed: endpoint cannot be found)/.test(
    json?.message ?? '',
  );

const isEndpointBlocked = (json: any) =>
  /^(The endpoint has been disabled|Control plane request failed: endpoint is)/.test(
    json?.message ?? '',
  );

function neonFailure(r: NeonResponse, write: boolean): NeonError {
  const { status, json, elapsedMs } = r;
  let hint: string;
  let kind: NeonErrorKind;

  if (isStale(json)) {
    kind = 'stale_connection';
    hint =
      "the stored connection string no longer works: stop retrying; only the connection's owner can paste a new one in Lovable connector settings";
  } else if (isEndpointBlocked(json)) {
    kind = 'endpoint_blocked';
    hint =
      "Neon is not serving this endpoint (disabled, or a quota or billing limit): log Neon's message; never retry unchanged";
  } else if (status === 413) {
    kind = 'too_large';
    hint =
      'request too large: split bulk writes into several `queries` batches; never retry unchanged';
  } else if (status === 507) {
    kind = 'too_large';
    hint = 'result too large: add LIMIT and paginate; never retry unchanged';
  } else if (status === 429) {
    kind = 'rate_limited';
    hint =
      'Connector gateway rate limit (per project), not Neon; the statement was not forwarded: batch with `queries`, cache, re-run after Retry-After';
  } else if (status === 0 || status === 502) {
    const slow = /^(TimeoutError|AbortError)/.test(json?.message ?? '') || elapsedMs >= 25_000;
    kind = write ? 'maybe_committed' : slow ? 'statement' : 'unavailable';
    hint = slow
      ? 'too slow: add an index, LIMIT, paginate, or move the work into Neon; never retry unchanged'
      : "the gateway could not reach Neon's regional proxy, or the network failed: see status.neon.tech and retry later";
    if (write) {
      hint = `the statement may have committed: check the row before re-running; ${hint}`;
    }
  } else if (json?.code === '42P01') {
    kind = 'statement';
    hint = 'table renamed or removed: stop';
  } else if (/^2[23]/.test(json?.code ?? '')) {
    kind = 'input';
    hint =
      'the values break a constraint or a type (unique, foreign key, check, cast): validate the input; never retry unchanged';
  } else if (/^Control plane request failed/.test(json?.message ?? '')) {
    kind = 'unavailable';
    hint =
      'Neon control-plane outage, not the statement and not the string: see status.neon.tech and retry later (reads only)';
  } else if (status === 400) {
    kind = 'statement';
    hint = 'fix the statement; never retry unchanged';
  } else if (status >= 500) {
    kind = 'unavailable';
    hint =
      'Neon error (a bare "Control plane request failed" is a Neon control-plane outage; a persistent 500 can be plan-quota exhaustion): log it';
  } else {
    kind = 'rejected';
    hint =
      'gateway rejection, not retryable: the request must be exactly POST /sql on a connection linked to this project';
  }

  const code = json?.code || json?.type;
  return Object.assign(
    new Error(
      `Neon ${status}${code ? ` ${code}` : ''}: ${json?.message ?? r.text.slice(0, 300)} (${hint})`,
    ),
    { status, code, body: r.text, kind },
  );
}

export function neonUserError(err: unknown): { status: number; message: string } {
  switch ((err as { kind?: string })?.kind) {
    case 'configuration':
      return {
        status: 503,
        message:
          'La conexión segura con Neon no está configurada en este despliegue. Revisa las claves del servidor.',
      };
    case 'stale_connection':
      return {
        status: 503,
        message:
          'La conexión a Neon ya no es válida. El propietario debe reemplazarla en las conexiones de Lovable.',
      };
    case 'endpoint_blocked':
      return {
        status: 503,
        message:
          'Neon no está disponible. El propietario debe revisar su endpoint y plan en Neon.',
      };
    case 'maybe_committed':
      return {
        status: 503,
        message:
          'El cambio puede haberse guardado. Actualiza para comprobarlo antes de intentar de nuevo.',
      };
    case 'too_large':
      return { status: 413, message: 'La solicitud es demasiado grande. Reduce el lote.' };
    case 'rate_limited':
      return { status: 429, message: 'Neon está ocupado. Intenta en un momento.' };
    case 'unavailable':
      return {
        status: 503,
        message: 'Neon no está disponible temporalmente. Intenta en un momento.',
      };
    case 'input':
      return {
        status: 400,
        message: 'Los valores no cumplen las restricciones. Revisa los datos.',
      };
    case 'statement':
      return {
        status: 400,
        message: 'La consulta a Neon no es válida. Revisa el esquema o los parámetros.',
      };
    case 'rejected':
      return {
        status: 502,
        message: 'El gateway rechazó la solicitud a Neon. Revisa la conexión vinculada.',
      };
    default:
      return { status: 500, message: 'No se pudo completar la operación en Neon.' };
  }
}

export async function neonQuery<T = NeonResult>(
  query: string | Statement[],
  params: unknown[] = [],
  headers: Record<string, string> = {},
): Promise<T> {
  const deadline = Date.now() + 30_000;
  const left = () => Math.max(0, deadline - Date.now());
  let retried429 = false;
  for (let attempt = 1; ; attempt++) {
    const r = await neonFetch(
      toBody(query, params),
      headers,
      AbortSignal.timeout(Math.max(1, left())),
    );
    if (r.status >= 200 && r.status < 300) return r.json as T;
    if (isStale(r.json) || isEndpointBlocked(r.json)) throw neonFailure(r, false);
    if (r.status === 429 && !retried429) {
      retried429 = true;
      const seconds = Math.min(Math.max(Number(r.retryAfter) || 1, 1), 15);
      await sleep(Math.min(seconds * 1000, left()));
      continue;
    }
    const backoff = 500 * 2 ** (attempt - 1);
    if ((r.status === 500 || r.status === 503) && attempt < 3 && backoff < left()) {
      await sleep(backoff);
      continue;
    }
    throw neonFailure(r, false);
  }
}

export async function neonExecute<T = NeonResult>(
  query: string | Statement[],
  params: unknown[] = [],
  headers: Record<string, string> = {},
): Promise<T> {
  const r = await neonFetch(toBody(query, params), headers);
  if (r.status >= 200 && r.status < 300) return r.json as T;
  throw neonFailure(r, true);
}
