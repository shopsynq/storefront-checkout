'use client';

import React, { createContext, useContext } from 'react';

export interface CheckoutNavigation {
  push: (path: string) => void;
  replace?: (path: string) => void;
}

const CheckoutNavigationContext = createContext<CheckoutNavigation | null>(null);

export function CheckoutNavigationProvider({
  navigate,
  replace: onReplace,
  children,
}: {
  navigate: CheckoutNavigation['push'];
  replace?: CheckoutNavigation['replace'];
  children: React.ReactNode;
}) {
  const value = React.useMemo(
    () => ({ push: navigate, replace: onReplace }),
    [navigate, onReplace],
  );

  return (
    <CheckoutNavigationContext.Provider value={value}>
      {children}
    </CheckoutNavigationContext.Provider>
  );
}

export function useCheckoutNavigation(): CheckoutNavigation {
  const ctx = useContext(CheckoutNavigationContext);
  if (!ctx) {
    return {
      push: (path: string) => {
        if (typeof window !== 'undefined') window.location.href = path;
      },
    };
  }
  return ctx;
}
