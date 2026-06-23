'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useShopsynqClient } from '@shopsynq/storefront-sdk/react';
import { checkoutKeys, useAddresses as useSdkAddresses, useCreateAddress as useSdkCreateAddress } from '@shopsynq/storefront-sdk/react';
import type { OrderPreview, AddressDto } from '@shopsynq/storefront-sdk';
import type { IAddress } from '@shopsynq/storefront-sdk';
import { shopsynqRequest } from '../lib/sdk-request';

export function useOrderPreviewExtended({
  orderItems,
  couponCode,
  address,
  customerPostalCode,
  paymentMethod,
  enabled = true,
}: {
  orderItems: Array<{
    id: number;
    quantity: number;
    variantId?: number;
    customization?: unknown;
  }>;
  couponCode?: string;
  customerPostalCode?: string;
  address?: {
    postalCode?: string;
    latitude?: number;
    longitude?: number;
    state?: string;
  };
  paymentMethod?: string;
  enabled?: boolean;
}) {
  const client = useShopsynqClient();

  return useQuery<OrderPreview>({
    queryKey: [
      'checkout',
      'preview-extended',
      orderItems,
      couponCode,
      address,
      customerPostalCode,
      paymentMethod,
    ],
    queryFn: () =>
      client.checkout.previewOrder(
        orderItems.map((i) => ({
          id: i.id,
          variantId: i.variantId ?? null,
          quantity: i.quantity,
          customization: i.customization,
        })),
        {
          couponCode,
          customerPostalCode: address?.postalCode || customerPostalCode,
          customerState: address?.state,
          customerLatitude: address?.latitude,
          customerLongitude: address?.longitude,
          paymentMethod,
        },
      ),
    enabled: enabled && orderItems.length > 0,
    staleTime: 10_000,
  });
}

export { useOrderPreviewExtended as useOrderPreview };

export function useAddresses(): ReturnType<typeof useSdkAddresses> {
  return useSdkAddresses();
}

export function useCreateAddress(): ReturnType<typeof useSdkCreateAddress> {
  return useSdkCreateAddress();
}

export function useUpdateAddress() {
  const client = useShopsynqClient();
  const queryClient = useQueryClient();

  return useMutation<IAddress, Error, { addressId: number; data: AddressDto }>({
    mutationFn: ({ addressId, data }) =>
      shopsynqRequest<IAddress>(
        client,
        'PATCH',
        `/online-orders/checkout/address/${addressId}`,
        data,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: checkoutKeys.addresses() });
    },
  });
}

export function useDeleteAddress() {
  const client = useShopsynqClient();
  const queryClient = useQueryClient();

  return useMutation<void, Error, { addressId: number }>({
    mutationFn: ({ addressId }) =>
      shopsynqRequest<void>(client, 'DELETE', `/online-orders/checkout/address/${addressId}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: checkoutKeys.addresses() });
    },
  });
}

export { usePlaceOrder } from '@shopsynq/storefront-sdk/react';
