export type Statement = { query: string; params?: unknown[] };
export type NeonResult = {
  rows: Record<string, unknown>[];
  fields: { name: string; dataTypeID: number }[];
  rowCount: number | null;
  command: string;
};
export type NeonBatchResult = { results: NeonResult[] };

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

type NeonHttpResponse = {
  status: number;
  retryAfter: string | null;
  text: string;
  json: any;
  elapsedMs: number;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function resolveNeonEndpoint(): { url: string; connectionString: string } {
  const connectionString = process.env['DATABASE_URL']?.trim();
  if (!connectionString) {
    throw Object.assign(new Error('Missing DATABASE_URL'), {
      kind: 'configuration' as const,
      status: 503,
    });
  }

  let parsed: URL;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw Object.assign(new Error('Invalid DATABASE_URL format'), {
      kind: 'configuration' as const,
      status: 503,
    });
  }

  const host = parsed.hostname;
  if (!host) {
    throw Object.assign(new Error('DATABASE_URL missing hostname'), {
      kind: 'configuration' as const,
      status: 503,
    });
  }

  const customEndpoint = process.env['NEON_HTTP_ENDPOINT']?.trim();
  const baseUrl = customEndpoint
    ? customEndpoint.replace(/\/+$/, '')
    : `https://${host}`;

  return {
    url: `${baseUrl}/sql`,
    connectionString,
  };
}

function isStale(json: any): boolean {
  const code = json?.code;
  const msg = String(json?.message ?? '');
  return (
    code === '28P01' ||
    code === '28000' ||
    /^(password authentication failed|role .* does not exist|database .* does not exist)/i.test(msg)
  );
}

function isEndpointBlocked(json: any): boolean {
  const msg = String(json?.message ?? '');
  return /endpoint has been disabled|quota|compute.*disabled|project.*suspended/i.test(msg);
}

function neonFailure(r: NeonHttpResponse, write: boolean): NeonError {
  const { status, json, elapsedMs } = r;
  const code = (json?.code || json?.type) as string | undefined;
  const rawMessage = String(json?.message ?? r.text.slice(0, 300) ?? 'Neon HTTP error');

  let kind: NeonErrorKind;
  let hint: string;

  if (isStale(json)) {
    kind = 'stale_connection';
    hint = 'credenciales o base de datos inválidas en DATABASE_URL';
  } else if (isEndpointBlocked(json)) {
    kind = 'endpoint_blocked';
    hint = 'endpoint de Neon deshabilitado o sin cuota disponible';
  } else if (status === 413 || status === 507) {
    kind = 'too_large';
    hint = 'consulta o resultado demasiado grande';
  } else if (status === 429) {
    kind = 'rate_limited';
    hint = 'límite de peticiones alcanzado en Neon';
  } else if (status === 0 || status === 502 || status === 504) {
    const slow = /^(TimeoutError|AbortError)/i.test(rawMessage) || elapsedMs >= 25_000;
    kind = write ? 'maybe_committed' : slow ? 'statement' : 'unavailable';
    hint = slow
      ? 'tiempo de espera agotado al consultar Neon'
      : 'no se pudo contactar el endpoint HTTP de Neon';
  } else if (code === '42P01' || code === '42703' || code === '42601' || status === 400) {
    kind = 'statement';
    hint = 'error de sintaxis, tabla o columna en la consulta SQL';
  } else if (code && /^2[23]/.test(code)) {
    kind = 'input';
    hint = 'violación de restricción o tipo de dato';
  } else if (status === 401 || status === 403) {
    kind = 'rejected';
    hint = 'Neon rechazó la conexión HTTP';
  } else if (status >= 500) {
    kind = 'unavailable';
    hint = 'error interno temporal en Neon';
  } else {
    kind = 'rejected';
    hint = 'respuesta inesperada del endpoint HTTP de Neon';
  }

  return Object.assign(
    new Error(`Neon HTTP ${status}${code ? ` ${code}` : ''}: ${rawMessage} (${hint})`),
    {
      status: status || 503,
      code,
      body: r.text,
      kind,
    },
  );
}

export function neonUserError(err: unknown): { status: number; message: string } {
  switch ((err as { kind?: string })?.kind) {
    case 'configuration':
      return {
        status: 503,
        message: 'Falta o es inválida DATABASE_URL en las variables de entorno del servidor.',
      };
    case 'stale_connection':
      return {
        status: 503,
        message: 'Las credenciales de Neon no son válidas. Revisa DATABASE_URL.',
      };
    case 'endpoint_blocked':
      return {
        status: 503,
        message: 'El endpoint de Neon está deshabilitado o sin cuota disponible.',
      };
    case 'maybe_committed':
      return {
        status: 503,
        message: 'El cambio puede haberse guardado. Actualiza para comprobarlo antes de reintentar.',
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
        message: 'Neon rechazó la solicitud. Revisa DATABASE_URL y el acceso del proyecto.',
      };
    default:
      return { status: 500, message: 'No se pudo completar la operación en Neon.' };
  }
}

function normalizeRows(raw: any): NeonResult {
  const rows = Array.isArray(raw?.rows) ? raw.rows : [];
  const fields = Array.isArray(raw?.fields) ? raw.fields : [];
  const rowCount = typeof raw?.rowCount === 'number' ? raw.rowCount : rows.length;
  const command = typeof raw?.command === 'string' ? raw.command : 'SELECT';
  return { rows, fields, rowCount, command };
}

async function neonHttpFetch(
  body: unknown,
  headers: Record<string, string>,
  signal?: AbortSignal,
): Promise<NeonHttpResponse> {
  const { url, connectionString } = resolveNeonEndpoint();
  const started = Date.now();

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': connectionString,
        ...headers,
      },
      body: JSON.stringify(body),
      ...(signal ? { signal } : {}),
    });

    const text = await res.text();
    let json: any = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { message: text };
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
      json: { message: String(err?.name ?? err?.message ?? err) },
      elapsedMs: Date.now() - started,
    };
  }
}

function buildPayload(query: string | Statement[], params: unknown[], arrayMode = false) {
  if (typeof query === 'string') {
    return { query, params, ...(arrayMode ? { arrayMode: true } : {}) };
  }
  return {
    queries: query.map((stmt) => ({
      query: stmt.query,
      params: stmt.params ?? [],
    })),
    ...(arrayMode ? { arrayMode: true } : {}),
  };
}

export async function neonQuery<T = NeonResult>(
  query: string | Statement[],
  params: unknown[] = [],
  headers: Record<string, string> = {},
): Promise<T> {
  const isBatch = Array.isArray(query);
  const deadline = Date.now() + 30_000;
  const left = () => Math.max(0, deadline - Date.now());
  let retried429 = false;

  for (let attempt = 1; ; attempt++) {
    const r = await neonHttpFetch(
      buildPayload(query, params, false),
      headers,
      AbortSignal.timeout(Math.max(1, left())),
    );

    if (r.status >= 200 && r.status < 300) {
      if (isBatch) {
        const batch = Array.isArray(r.json?.results)
          ? r.json.results.map(normalizeRows)
          : [];
        return { results: batch } as T;
      }
      return normalizeRows(r.json) as T;
    }

    if (isStale(r.json) || isEndpointBlocked(r.json)) {
      throw neonFailure(r, false);
    }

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
  const isBatch = Array.isArray(query);
  const r = await neonHttpFetch(buildPayload(query, params, false), headers);

  if (r.status >= 200 && r.status < 300) {
    if (isBatch) {
      const batch = Array.isArray(r.json?.results)
        ? r.json.results.map(normalizeRows)
        : [];
      return { results: batch } as T;
    }
    return normalizeRows(r.json) as T;
  }

  throw neonFailure(r, true);
}
