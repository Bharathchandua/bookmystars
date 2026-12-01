/**
 * BookMyStars User Portal - Central Backend Configuration
 * Change BACKEND_ENV to 'local' or 'cloud' to switch the entire application backend.
 */
export const BACKEND_ENV = 'local'; // 'local' | 'cloud'

const DIRECT_CLOUD_ORIGIN = 'https://bookmystarsproduct.cloudjiffy.net';
const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

// In hosted production (*.pages.dev / custom domain), route through same-origin Cloudflare Pages
// edge proxy (_worker.js) so client ISP/DNS/TLS-renegotiation quirks never block backend access.
export const CLOUD_ORIGIN =
  isLocalHost || typeof window === 'undefined' ? DIRECT_CLOUD_ORIGIN : window.location.origin;

export const BACKENDS = {
  local: {
    users: 'http://localhost:8080',
    admin: 'http://localhost:8081',
  },
  cloud: {
    users: `${CLOUD_ORIGIN}/bmsuser`,
    admin: `${CLOUD_ORIGIN}/bmsadmin`,
  },
};

// Allows dynamic override via localStorage.setItem('bms_api_override', 'http://localhost:8080')
const savedOverride = typeof window !== 'undefined' ? localStorage.getItem('bms_api_override') : null;

export const API_BASE_URL =
  savedOverride ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? `${BACKENDS.cloud.users}/api` : `${BACKENDS[BACKEND_ENV].users}/api`);

export default BACKENDS;
