/**
 * BookMyStars Partner Portal - Central API Configuration
 */
export const BACKEND_ENV = 'local'; // 'local' | 'cloud'

const DIRECT_CLOUD_ORIGIN = 'https://bookmystarsproduct.cloudjiffy.net';
const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const CLOUD_ORIGIN =
  isLocalHost || typeof window === 'undefined' ? DIRECT_CLOUD_ORIGIN : window.location.origin;

export const BACKENDS = {
  local: {
    partner: 'http://localhost:8083',
    userUi: 'http://localhost:5173',
    clientUi: 'http://localhost:5174',
  },
  cloud: {
    partner: `${CLOUD_ORIGIN}/bmspartner`,
    userUi: 'https://userbms.pages.dev',
    clientUi: 'https://clientbms.pages.dev',
  },
};

const savedOverride = typeof window !== 'undefined' ? localStorage.getItem('bms_partner_api_override') : null;

export const BACKEND_SERVER_URL =
  import.meta.env.PROD
    ? BACKENDS.cloud.partner
    : (BACKENDS[BACKEND_ENV]?.partner || 'http://localhost:8083');

export const API_BASE_URL =
  savedOverride ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? `${BACKENDS.cloud.partner}/api` : '/api');

export const USER_PORTAL_URL =
  import.meta.env.VITE_USER_UI_URL ||
  (import.meta.env.PROD ? BACKENDS.cloud.userUi : BACKENDS[BACKEND_ENV].userUi);

export const CLIENT_PORTAL_URL =
  import.meta.env.VITE_CLIENT_UI_URL ||
  (import.meta.env.PROD ? BACKENDS.cloud.clientUi : BACKENDS[BACKEND_ENV].clientUi);

export const PARTNER_PORTAL_URL = '';

export default API_BASE_URL;
