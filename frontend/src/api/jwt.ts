/**
 * JWT decoding helpers.
 *
 * <p>The decode is <strong>not</strong> a signature check — it only reads the
 * payload for client-side UI affordances (show/hide admin nav, show username).
 * The backend remains the source of truth for authorisation; a forged token
 * will still be rejected by every authenticated request.
 */
export interface JwtPayload {
  sub?: string;
  role?: string | string[];
  exp?: number;
  iat?: number;
}

/**
 * Decode the JWT payload without verifying the signature.
 * Returns `null` for malformed/empty tokens.
 */
export function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payloadB64 = parts[1];
    if (!payloadB64) return null;

    // JWT uses base64url; pad to base64 for atob.
    const base64 = payloadB64.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const json = atob(padded);
    // Handle UTF-8 codepoints correctly.
    const decoded = decodeURIComponent(
      Array.from(json)
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    return JSON.parse(decoded) as JwtPayload;
  } catch {
    return null;
  }
}
