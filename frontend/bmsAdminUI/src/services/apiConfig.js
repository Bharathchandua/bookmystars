/**
 * BookMyStars Admin Portal - Central Environment-Aware API Configuration
 */

export const BACKEND_ENV = 'cloud'; // 'local' | 'cloud'

const DIRECT_CLOUD_ORIGIN = 'https://bookmystarsproduct.cloudjiffy.net';
const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const CLOUD_ORIGIN =
  isLocalHost || typeof window === 'undefined' ? DIRECT_CLOUD_ORIGIN : window.location.origin;

export const BACKENDS = {
  local: {
    admin: 'http://localhost:8081',
    users: 'http://localhost:8080',
    partner: 'http://localhost:8083',
    client: 'http://localhost:8084',
  },
  cloud: {
    admin: `${CLOUD_ORIGIN}/bmsadmin`,
    users: `${CLOUD_ORIGIN}/bmsuser`,
    partner: `${CLOUD_ORIGIN}/bmspartner`,
    client: `${CLOUD_ORIGIN}/bmsclient`,
  },
};

const savedOverride = typeof window !== 'undefined' ? localStorage.getItem('bms_api_override') : null;

export const API_BASE_URL =
  savedOverride ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? `${BACKENDS.cloud.admin}/api` : `${BACKENDS[BACKEND_ENV].admin}/api`);

export default {
  API_BASE_URL,
  BACKENDS,
  BACKEND_ENV,
};
