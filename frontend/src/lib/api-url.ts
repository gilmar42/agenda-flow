const PRODUCTION_DEFAULT_API_URL = '/api';
const DEVELOPMENT_DEFAULT_API_URL = 'http://localhost:3001/api';

function isPlaceholderUrl(value: string) {
  return /seu[_-]?dominio|seu[_-]?dominio[_-]?ou[_-]?ip|SEU_DOMINIO|SEU_DOMINIO_OU_IP/i.test(
    value,
  );
}

export function getApiUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  const defaultUrl =
    process.env.NODE_ENV === 'production'
      ? PRODUCTION_DEFAULT_API_URL
      : DEVELOPMENT_DEFAULT_API_URL;

  if (!configuredUrl || isPlaceholderUrl(configuredUrl)) {
    return defaultUrl;
  }

  return configuredUrl.replace(/\/+$/, '');
}

export const apiUrl = getApiUrl();
