/* Integrity and authenticity. Uses Web Crypto, which exists in browsers, Node, Deno and Tauri. */

export type Bytes = Uint8Array<ArrayBuffer>;

/** Copies when needed so Web Crypto and Blob always receive a plain ArrayBuffer. */
export function toBytes(data: ArrayBuffer | Uint8Array): Bytes {
  if (data instanceof Uint8Array) {
    return data.buffer instanceof ArrayBuffer ? (data as Bytes) : new Uint8Array(data);
  }
  return new Uint8Array(data);
}

export async function sha256(data: ArrayBuffer | Uint8Array | string): Promise<string> {
  const bytes = typeof data === 'string' ? toBytes(new TextEncoder().encode(data)) : toBytes(data);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  let hex = '';
  for (const byte of digest) hex += byte.toString(16).padStart(2, '0');
  return hex;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(text: string): Bytes {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const CURVE = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const;

/** Public keys the app trusts, by key id. The value is a base64url encoded raw P-256 point. */
export type TrustedKeys = Record<string, string>;

/** Creates a signing key pair. Runs on the server only; the private key never reaches an app. */
export async function createSigningKey(): Promise<{ keyId: string; publicKey: string; privateKey: JsonWebKey }> {
  const pair = await crypto.subtle.generateKey(CURVE, true, ['sign', 'verify']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  return {
    keyId: (await sha256(raw)).slice(0, 16),
    publicKey: toBase64Url(raw),
    privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

export async function signText(text: string, privateKey: JsonWebKey): Promise<string> {
  const key = await crypto.subtle.importKey('jwk', privateKey, CURVE, false, ['sign']);
  const signature = await crypto.subtle.sign(SIGN, key, toBytes(new TextEncoder().encode(text)));
  return toBase64Url(new Uint8Array(signature));
}

export async function verifyText(
  text: string,
  signature: { keyId: string; value: string } | null | undefined,
  trusted: TrustedKeys,
): Promise<boolean> {
  if (!signature) return false;
  const publicKey = trusted[signature.keyId];
  if (!publicKey) return false;
  try {
    const key = await crypto.subtle.importKey('raw', fromBase64Url(publicKey), CURVE, false, ['verify']);
    return await crypto.subtle.verify(SIGN, key, fromBase64Url(signature.value), toBytes(new TextEncoder().encode(text)));
  } catch {
    return false;
  }
}
