/**
 * In-memory sliding window rate limiter.
 * Designed for serverless-compatible Next.js API routes.
 *
 * NOTE: In a multi-instance production deployment (e.g., Vercel serverless),
 * each instance maintains its own Map. For strict global rate limiting,
 * use Redis or an external store. This implementation is sufficient for
 * single-server deployments and provides meaningful protection against
 * brute force and volumetric attacks.
 */

interface RateLimitEntry {
  timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();

// Auto-cleanup stale entries every 5 minutes
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanup(windowMs: number) {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  const cutoff = now - windowMs;
  for (const [key, entry] of store.entries()) {
    entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);
    if (entry.timestamps.length === 0) store.delete(key);
  }
}

interface RateLimitConfig {
  /** Jumlah request maksimal dalam window */
  maxRequests: number;
  /** Durasi window dalam milidetik */
  windowMs: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

/**
 * Cek apakah sebuah key (biasanya IP) masih dalam batas rate limit.
 *
 * @example
 * const ip = req.headers.get("x-forwarded-for") || "unknown";
 * const result = checkRateLimit(ip, { maxRequests: 5, windowMs: 60_000 });
 * if (!result.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
 */
export function checkRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const cutoff = now - config.windowMs;

  cleanup(config.windowMs);

  let entry = store.get(key);
  if (!entry) {
    entry = { timestamps: [] };
    store.set(key, entry);
  }

  // Hapus timestamp yang sudah expired
  entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

  if (entry.timestamps.length >= config.maxRequests) {
    const oldestInWindow = entry.timestamps[0];
    const retryAfterMs = oldestInWindow + config.windowMs - now;
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, retryAfterMs),
    };
  }

  entry.timestamps.push(now);
  return {
    allowed: true,
    remaining: config.maxRequests - entry.timestamps.length,
    retryAfterMs: 0,
  };
}

/**
 * Ekstrak IP address dari request headers.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

// ── Preset Konfigurasi ──────────────────────────────

/** Login: 5 percobaan per menit */
export const RATE_LIMIT_AUTH = { maxRequests: 5, windowMs: 60_000 };

/** Lacak PIN: 5 percobaan per menit */
export const RATE_LIMIT_LACAK = { maxRequests: 5, windowMs: 60_000 };

/** Upload: 10 file per menit */
export const RATE_LIMIT_UPLOAD = { maxRequests: 10, windowMs: 60_000 };

/** Pengajuan Tiket Tamu Publik: 3 pengajuan per jam per IP */
export const RATE_LIMIT_TAMU = { maxRequests: 3, windowMs: 3_600_000 };
