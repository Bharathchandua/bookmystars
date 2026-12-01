/**
 * BookMyStars User/Talent Portal - Central API Configuration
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
    users: 'http://localhost:8080',
    admin: 'http://localhost:8081',
    partner: 'http://localhost:8083',
    client: 'http://localhost:8084',
    clientUi: 'http://localhost:5174',
    partnerUi: 'http://localhost:5175',
    adminUi: 'http://localhost:5170',
  },
  cloud: {
    users: `${CLOUD_ORIGIN}/bmsuser`,
    admin: `${CLOUD_ORIGIN}/bmsadmin`,
    partner: `${CLOUD_ORIGIN}/bmspartner`,
    client: `${CLOUD_ORIGIN}/bmsclient`,
    clientUi: 'https://clientbms.pages.dev',
    partnerUi: 'https://partnerbms.pages.dev',
    adminUi: 'https://adminbms.pages.dev',
  },
};

const savedOverride = typeof window !== 'undefined' ? localStorage.getItem('bms_api_override') : null;

export const BACKEND_SERVER_URL =
  import.meta.env.PROD
    ? BACKENDS.cloud.users
    : (BACKENDS[BACKEND_ENV]?.users || 'http://localhost:8080');

export const API_BASE_URL =
  savedOverride ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? `${BACKENDS.cloud.users}/api` : '/api');

export const CLIENT_PORTAL_URL =
  import.meta.env.VITE_CLIENT_UI_URL ||
  (import.meta.env.PROD ? BACKENDS.cloud.clientUi : BACKENDS[BACKEND_ENV].clientUi);

export const PARTNER_PORTAL_URL =
  import.meta.env.VITE_PARTNER_UI_URL ||
  (import.meta.env.PROD ? BACKENDS.cloud.partnerUi : BACKENDS[BACKEND_ENV].partnerUi);

export const ADMIN_PORTAL_URL =
  import.meta.env.VITE_ADMIN_UI_URL ||
  (import.meta.env.PROD ? BACKENDS.cloud.adminUi : BACKENDS[BACKEND_ENV].adminUi);

export const USER_PORTAL_URL = '';

export default API_BASE_URL;
