import { ZodError } from 'zod';
import { HttpError } from './auth.server';
import { neonUserError } from './neon.server';

export async function api(operation: () => Promise<Response | unknown>) {
  try {
    const value = await operation();
    return value instanceof Response
      ? value
      : Response.json(value, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json(
        { error: error.message },
        { status: error.status, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    if (error instanceof ZodError) {
      return Response.json(
        { error: error.issues[0]?.message ?? 'Datos inválidos.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    if (error instanceof Error && error.message === 'ACTIVIDAD_INVALIDA') {
      return Response.json(
        { error: 'La actividad no está asignada a esta agencia activa.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    console.error('Neon operation failed', {
      message: error instanceof Error ? error.message : 'Unknown failure',
      code: (error as { code?: string })?.code,
      kind: (error as { kind?: string })?.kind,
      cause: (error as { cause?: unknown })?.cause,
    });
    const failure = neonUserError(error);
    return Response.json(
      { error: failure.message },
      { status: failure.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
