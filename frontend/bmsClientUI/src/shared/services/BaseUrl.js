/**
 * BookMyStars Client Portal - Global Base URL Configuration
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
    client: 'http://localhost:8084',
    users: 'http://localhost:8080',
    userUi: 'http://localhost:5173',
  },
  cloud: {
    client: `${CLOUD_ORIGIN}/bmsclient`,
    users: `${CLOUD_ORIGIN}/bmsuser`,
    userUi: 'https://userbms.pages.dev',
  },
};

export const BACKEND_SERVER_URL =
  import.meta.env.PROD
    ? BACKENDS.cloud.client
    : (BACKENDS[BACKEND_ENV]?.client || 'http://localhost:8084');

export const USER_BACKEND_URL =
  import.meta.env.PROD
    ? BACKENDS.cloud.users
    : (BACKENDS[BACKEND_ENV]?.users || 'http://localhost:8080');

export const API_BASE_URL =
  typeof window !== 'undefined' && localStorage.getItem('bms_client_api_override')
    ? `${localStorage.getItem('bms_client_api_override')}/api`
    : import.meta.env.PROD
    ? `${BACKENDS.cloud.client}/api`
    : '/api';

export default API_BASE_URL;
