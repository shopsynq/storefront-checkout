import { createStorageAdapter, TokenManager } from '@shopsynq/storefront-sdk';
import type { CheckoutClientLike } from './checkout-client';

const tokenManager = new TokenManager({
  storage: createStorageAdapter('localStorage'),
});

export async function shopsynqRequest<T>(
  client: CheckoutClientLike,
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const token = tokenManager.getAccessToken();
  const url = `${client.baseUrl.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-tenant-id': client.storeId,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
