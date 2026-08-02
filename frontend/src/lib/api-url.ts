const DEFAULT_API_URL = '/api';

function isPlaceholderUrl(value: string) {
  return /seu[_-]?dominio|seu[_-]?dominio[_-]?ou[_-]?ip|SEU_DOMINIO|SEU_DOMINIO_OU_IP/i.test(
    value,
  );
}

export function getApiUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (configuredUrl && !isPlaceholderUrl(configuredUrl)) {
    return configuredUrl.replace(/\/+$/, '');
  }

  return DEFAULT_API_URL;
}

export const apiUrl = getApiUrl();
