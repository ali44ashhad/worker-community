/** Browser origins allowed for CORS and Socket.io (keep in sync). */
const PRODUCTION_ORIGINS = [
  "https://worker-community.vercel.app",
  "https://www.commun.in",
  "https://commun.in",
];

const DEV_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:5175",
  "http://localhost:3000",
  "http://localhost:8081",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:8081",
  "http://10.0.2.2:3000",
  "http://10.0.2.2:8081",
];

const LOCAL_DEV_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/i;

export const ALLOWED_ORIGINS = new Set(
  process.env.NODE_ENV === "production"
    ? PRODUCTION_ORIGINS
    : [...PRODUCTION_ORIGINS, ...DEV_ORIGINS]
);

export const ALLOWED_ORIGINS_LIST = [...ALLOWED_ORIGINS];

export function isOriginAllowed(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (process.env.NODE_ENV !== "production" && LOCAL_DEV_ORIGIN_REGEX.test(origin)) {
    return true;
  }
  return false;
}
