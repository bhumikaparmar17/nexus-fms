/**
 * Production Safety Guards for Nexus FMS Backend
 * ----------------------------------------------
 * Prevents accidental production side effects (live cron schedulers, live Twilio SMS
 * with localhost links) when running the backend in local development, while
 * preserving existing Railway production behavior.
 */

const LOCALHOST_RE = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i;

const isLocalFrontendUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  return LOCALHOST_RE.test(url.trim());
};

const isProductionRuntime = (env = process.env) => {
  const nodeEnv = String(env.NODE_ENV || '').trim().toLowerCase();
  return (
    nodeEnv === 'production' ||
    Boolean(env.RAILWAY_ENVIRONMENT || env.RAILWAY_PROJECT_ID || env.RAILWAY_SERVICE_ID)
  );
};

/**
 * Determine whether background cron schedulers should initialize.
 *
 * Rules:
 * 1. Explicit ENABLE_SCHEDULERS=false -> always DISABLED.
 * 2. Localhost FRONTEND_URL -> BLOCKED unless ALLOW_LOCALHOST_SCHEDULERS=true
 *    (prevents sending unusable http://localhost links to real tenants).
 * 3. Explicit ENABLE_SCHEDULERS=true -> ENABLED (when FRONTEND_URL is safe).
 * 4. Missing ENABLE_SCHEDULERS:
 *    - Production runtime (Railway / NODE_ENV=production) -> ENABLED (preserves existing live prod behavior).
 *    - Local development -> DISABLED by default (safe default).
 */
const shouldStartSchedulers = (env = process.env) => {
  const explicit = String(env.ENABLE_SCHEDULERS || '').trim().toLowerCase();
  const frontendUrl = env.FRONTEND_URL || env.VITE_PUBLIC_APP_URL || env.PUBLIC_APP_URL || '';
  const localFrontend = isLocalFrontendUrl(frontendUrl);
  const allowLocalhost = String(env.ALLOW_LOCALHOST_SCHEDULERS || '').trim().toLowerCase() === 'true';

  if (explicit === 'false' || explicit === '0') {
    return { allowed: false, reason: 'Disabled explicitly via ENABLE_SCHEDULERS=false' };
  }

  if (localFrontend && !allowLocalhost) {
    return {
      allowed: false,
      reason: 'Blocked because FRONTEND_URL points to localhost (prevents sending unusable localhost links to tenants)',
    };
  }

  if (explicit === 'true' || explicit === '1') {
    return { allowed: true, reason: 'Explicitly enabled via ENABLE_SCHEDULERS=true' };
  }

  if (isProductionRuntime(env)) {
    return { allowed: true, reason: 'Production runtime detected (preserved existing production scheduler behavior)' };
  }

  return {
    allowed: false,
    reason: 'Local development default (set ENABLE_SCHEDULERS=true with a non-localhost FRONTEND_URL to enable)',
  };
};

/**
 * Determine whether SMS provider should run in isolated local mock mode.
 *
 * Rules:
 * 1. Production runtime -> NEVER auto-mocked (existing live SMS delivery is 100% preserved).
 * 2. Non-production with SMS_MODE=mock -> MOCKED.
 * 3. Non-production with localhost FRONTEND_URL and ALLOW_LIVE_SMS_IN_DEV != 'true' -> MOCKED
 *    (prevents sending real Twilio SMS with localhost links from local dev).
 */
const shouldUseMockSms = (env = process.env) => {
  const prod = isProductionRuntime(env);
  const smsMode = String(env.SMS_MODE || '').trim().toLowerCase();
  const allowLiveInDev = String(env.ALLOW_LIVE_SMS_IN_DEV || '').trim().toLowerCase() === 'true';
  const frontendUrl = env.FRONTEND_URL || env.VITE_PUBLIC_APP_URL || env.PUBLIC_APP_URL || '';

  // Never activate mock mode automatically in production
  if (prod) {
    return { mock: false, reason: 'Production runtime — live SMS provider active' };
  }

  if (smsMode === 'mock' || smsMode === 'simulator') {
    return { mock: true, reason: 'Local development SMS_MODE=mock enabled' };
  }

  if (isLocalFrontendUrl(frontendUrl) && !allowLiveInDev) {
    return {
      mock: true,
      reason: 'Local development safety guard: FRONTEND_URL is localhost and ALLOW_LIVE_SMS_IN_DEV is not true',
    };
  }

  return { mock: false, reason: 'Live SMS allowed' };
};

module.exports = {
  isLocalFrontendUrl,
  isProductionRuntime,
  shouldStartSchedulers,
  shouldUseMockSms,
};
