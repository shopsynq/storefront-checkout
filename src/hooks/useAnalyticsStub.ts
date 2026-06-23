'use client';

import { useCheckout } from '../providers/CheckoutProvider';

/** Analytics stub — real tracking wired via CheckoutProvider analytics prop */
export function useUmamiTracking() {
  const { analytics } = useCheckout();
  return {
    trackCheckoutStarted: (cartValue: number, itemCount: number) => {
      analytics.onCheckoutStarted?.(cartValue, itemCount);
    },
    trackOrderCompleted: (orderId: string, orderTotal: number, itemCount: number) => {
      analytics.onOrderCompleted?.(orderId, orderTotal, itemCount);
    },
  };
}
