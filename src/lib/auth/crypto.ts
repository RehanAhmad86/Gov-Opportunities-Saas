import {
  createHash,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keyLen: 64 } as const;

function scryptAsync(
  password: string,
  salt: Buffer,
  keyLen: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      keyLen,
      { N: SCRYPT_PARAMS.N, r: SCRYPT_PARAMS.r, p: SCRYPT_PARAMS.p },
      (err, derivedKey) => {
        if (err) reject(err);
        else resolve(derivedKey);
      }
    );
  });
}

/**
 * Hashes a plaintext password using per-user 16-byte salt and Node scrypt.
 * Format: scrypt$N$r$p$saltBase64Url$hashBase64Url
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, SCRYPT_PARAMS.keyLen);
  return [
    "scrypt",
    String(SCRYPT_PARAMS.N),
    String(SCRYPT_PARAMS.r),
    String(SCRYPT_PARAMS.p),
    salt.toString("base64url"),
    derived.toString("base64url"),
  ].join("$");
}

/**
 * Verifies a password in constant time against a stored scrypt hash.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const salt = Buffer.from(parts[4], "base64url");
  const expected = Buffer.from(parts[5], "base64url");
  if (salt.length < 16 || expected.length !== SCRYPT_PARAMS.keyLen) {
    return false;
  }

  const derived = await scryptAsync(password, salt, expected.length);
  return timingSafeEqual(derived, expected);
}

/**
 * Generates a high-entropy URL-safe bearer token (default 32 bytes = 256 bits).
 */
export function generateSecureToken(byteLength = 32): string {
  return randomBytes(byteLength).toString("base64url");
}

/**
 * One-way SHA-256 hex digest for storing session, reset, verify, and ICS tokens safely.
 */
export function sha256Hex(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}

/**
 * Keyed HMAC-SHA256 digest used to anonymize IP addresses cleanly in logs and rate-limit keys.
 */
export function hmacIdentifier(value: string): string {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.INGESTION_ADMIN_SECRET ||
    "findgovaid-dev-hmac-fallback";
  return createHmac("sha256", secret).update(value, "utf8").digest("hex");
}
