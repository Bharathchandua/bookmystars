/**
 * BookMyStars Partner Portal - Global Base URL Configuration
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
  },
  cloud: {
    partner: `${CLOUD_ORIGIN}/bmspartner`,
    userUi: 'https://userbms.pages.dev',
  },
};

export const BACKEND_SERVER_URL =
  import.meta.env.PROD
    ? BACKENDS.cloud.partner
    : (BACKENDS[BACKEND_ENV]?.partner || 'http://localhost:8083');

export const API_BASE_URL =
  typeof window !== 'undefined' && localStorage.getItem('bms_partner_api_override')
    ? `${localStorage.getItem('bms_partner_api_override')}/api`
    : import.meta.env.PROD
    ? `${BACKENDS.cloud.partner}/api`
    : '/api';

export default API_BASE_URL;
