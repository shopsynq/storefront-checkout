'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  useCheckoutSettings,
  useStorefrontAuthSettings,
} from '@shopsynq/storefront-sdk/react';
import type { StorefrontAuthConfig } from '@shopsynq/storefront-sdk';
import type { PublicCheckoutSettings, StoreAvailability } from '@shopsynq/storefront-sdk';
import type { AddressDto, PaymentMethod, CheckoutAnalyticsCallbacks, CheckoutExtensibility } from '../types';

const ADDRESS_STORAGE_KEY = 'shopsynq_checkout_address';

export interface CheckoutContextType {
  currentStep: number;
  setCurrentStep: (step: number) => void;
  address: AddressDto | null;
  setAddress: (addr: AddressDto | null) => void;
  paymentMethod: PaymentMethod | null;
  setPaymentMethod: (method: PaymentMethod) => void;
  checkoutSettings: PublicCheckoutSettings;
  isCheckoutSettingsLoading: boolean;
  paymentGateways: ReturnType<typeof useCheckoutSettings>['paymentGateways'];
  paymentMethods: ReturnType<typeof useCheckoutSettings>['paymentMethods'];
  calculateDeliveryCharge: (orderTotal: number) => number;
  validateMinimumOrder: (orderTotal: number) => { isValid: boolean; message?: string };
  availablePaymentMethods: ReturnType<typeof useCheckoutSettings>['getAvailablePaymentMethods'] extends () => infer R ? R : never;
  storeAvailability: StoreAvailability;
  authSettings: StorefrontAuthConfig;
  isAuthSettingsLoading: boolean;
  isCheckoutBlocked: boolean;
  isCatalogueMode: boolean;
  catalogueCtaMode: PublicCheckoutSettings['catalogueCtaMode'];
  catalogueCtaNumber: string | null;
  catalogueCtaText: string;
  catalogueHidePrices: boolean;
  analytics: CheckoutAnalyticsCallbacks;
  extensibility: CheckoutExtensibility;
  shopPath: string;
}

const CheckoutContext = createContext<CheckoutContextType | null>(null);

export function useCheckout(): CheckoutContextType {
  const ctx = useContext(CheckoutContext);
  if (!ctx) throw new Error('useCheckout must be used within CheckoutProvider');
  return ctx;
}

export function CheckoutProvider({
  children,
  analytics,
  extensibility,
  shopPath = '/shop',
}: {
  children: React.ReactNode;
  analytics?: CheckoutAnalyticsCallbacks;
  extensibility?: CheckoutExtensibility;
  shopPath?: string;
}) {
  const {
    checkoutSettings,
    paymentGateways,
    paymentMethods,
    isFetching: isCheckoutSettingsLoading,
    calculateDeliveryCharge,
    validateMinimumOrder,
    getAvailablePaymentMethods,
    storeAvailability,
  } = useCheckoutSettings();

  const {
    authSettings,
    isFetching: isAuthSettingsLoading,
    isCheckoutBlocked,
  } = useStorefrontAuthSettings();

  const [currentStep, setCurrentStep] = useState(1);
  const [address, setAddressState] = useState<AddressDto | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cached = localStorage.getItem(ADDRESS_STORAGE_KEY);
    if (cached) {
      try {
        setAddressState(JSON.parse(cached));
      } catch {
        /* ignore */
      }
    }
  }, []);

  const setAddress = (addr: AddressDto | null) => {
    setAddressState(addr);
    if (typeof window !== 'undefined') {
      if (addr) localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(addr));
      else localStorage.removeItem(ADDRESS_STORAGE_KEY);
    }
  };

  const value: CheckoutContextType = {
    currentStep,
    setCurrentStep,
    address,
    setAddress,
    paymentMethod,
    setPaymentMethod,
    checkoutSettings,
    isCheckoutSettingsLoading,
    paymentGateways,
    paymentMethods,
    calculateDeliveryCharge,
    validateMinimumOrder,
    availablePaymentMethods: getAvailablePaymentMethods(),
    storeAvailability,
    authSettings,
    isAuthSettingsLoading,
    isCheckoutBlocked,
    isCatalogueMode: checkoutSettings.catalogueMode,
    catalogueCtaMode: checkoutSettings.catalogueCtaMode,
    catalogueCtaNumber: checkoutSettings.catalogueCtaNumber,
    catalogueCtaText: checkoutSettings.catalogueCtaText,
    catalogueHidePrices: checkoutSettings.catalogueHidePrices,
    analytics: analytics ?? {},
    extensibility: extensibility ?? {},
    shopPath,
  };

  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>;
}
