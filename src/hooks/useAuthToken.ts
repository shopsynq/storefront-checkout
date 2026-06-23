'use client';

import { useAuth } from '@shopsynq/storefront-sdk/react';

export function useIsAuthenticated(): boolean {
  const { isAuthenticated } = useAuth();
  return isAuthenticated;
}
