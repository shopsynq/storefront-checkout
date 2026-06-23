export interface CheckoutTheme {
  primary?: string;
  background?: string;
  card?: string;
  foreground?: string;
  border?: string;
}

export interface CheckoutAnalyticsCallbacks {
  onCheckoutStarted?: (cartValue: number, itemCount: number) => void;
  onOrderCompleted?: (orderId: string, orderTotal: number, itemCount: number) => void;
}

export interface CheckoutExtensibility {
  /** Attach extra fields (e.g. zimca customization) when serializing cart line items */
  serializeCartItem?: (item: unknown) => Record<string, unknown>;
  /** Render extra content under an order line in the summary */
  renderOrderLineExtra?: (item: unknown) => React.ReactNode;
}

export type CheckoutFlowMode = 'page' | 'drawer';
export type CheckoutFlowRoute = 'checkout' | 'cart';

export interface CheckoutFlowProps {
  mode?: CheckoutFlowMode;
  route?: CheckoutFlowRoute;
  theme?: CheckoutTheme;
  showAuth?: boolean;
  onOrderSuccess?: (orderId: number, orderNumber: string) => void;
  onClose?: () => void;
}

export type PaymentMethod = 'COD' | 'RAZORPAY' | 'STRIPE' | 'PAYU' | 'WHATSAPP';

export interface AddressDto {
  customerName?: string;
  phonenumber?: string;
  street1: string;
  street2?: string;
  landmark?: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  latitude?: number;
  longitude?: number;
  formattedAddress?: string;
}

import type React from 'react';

export type {
  OrderPreview,
  PreviewOrderItem,
  AddressDto as CheckoutAddressDto,
} from '@shopsynq/storefront-sdk';
export type { IAddress as Address } from '@shopsynq/storefront-sdk';
export type { StorefrontAuthMethod } from '@shopsynq/storefront-sdk';
