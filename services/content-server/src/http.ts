import type { IncomingMessage, ServerResponse } from 'node:http';
import { AdminError, type AdminErrorCode } from '@zero1/core';

const STATUS: Record<AdminErrorCode, number> = {
  'signed-out': 401,
  'wrong-credentials': 401,
  'too-many-attempts': 429,
  conflict: 409,
  invalid: 422,
  'not-found': 404,
  'too-large': 413,
  busy: 503,
  offline: 503,
  server: 500,
};

export async function readBody(request: IncomingMessage, limit: number): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(request.headers['content-length'] ?? 0) > limit) throw new AdminError('too-large', 'This is too large.');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > limit) throw new AdminError('too-large', 'This is too large.');
    chunks.push(chunk);
  }
  return Uint8Array.from(Buffer.concat(chunks, size));
}

export async function readJson(request: IncomingMessage, limit = 32 * 1024 * 1024): Promise<unknown> {
  const bytes = await readBody(request, limit);
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new AdminError('invalid', 'The request could not be read.');
  }
}

export function sendJson(response: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers });
  response.end(JSON.stringify(body));
}

export function sendError(response: ServerResponse, error: unknown): void {
  if (response.headersSent) {
    response.destroy();
    return;
  }
  if (error instanceof AdminError) {
    sendJson(response, STATUS[error.code], { error: { code: error.code, message: error.message, details: error.details } });
    return;
  }
  // The cause belongs in the log, not in an answer.
  console.error(error);
  sendJson(response, 500, { error: { code: 'server', message: 'Something went wrong on the server.' } });
}

export function cookie(request: IncomingMessage, name: string): string | undefined {
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return undefined;
}
