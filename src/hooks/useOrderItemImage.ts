'use client';

import { useMemo } from 'react';
import { useCart } from '@shopsynq/storefront-sdk/react';

export function useOrderItemImages() {
  const { items: cartItems } = useCart();

  const imageMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ci of cartItems) {
      const variantImg =
        ci.variation?.images?.[0]?.mediaAsset?.smallUrl ||
        ci.variation?.images?.[0]?.mediaAsset?.url;
      const productImg =
        ci.product?.images?.[0]?.mediaAsset?.smallUrl ||
        ci.product?.images?.[0]?.mediaAsset?.url;
      const img = variantImg || productImg;
      if (!img) continue;

      map[`${ci.productId}`] = productImg || img;
      if (ci.variationId) {
        map[`${ci.productId}-${ci.variationId}`] = img;
      }
    }
    return map;
  }, [cartItems]);

  const getImage = (item: {
    product?: { id?: number; images?: Array<{ mediaAsset?: { smallUrl?: string; url?: string } }> };
    selectedVariation?: { id?: number; images?: Array<{ mediaAsset?: { smallUrl?: string; url?: string } }> };
  }): string => {
    const apiVariantImg =
      item.selectedVariation?.images?.[0]?.mediaAsset?.smallUrl ||
      item.selectedVariation?.images?.[0]?.mediaAsset?.url;
    if (apiVariantImg) return apiVariantImg;

    const apiProductImg =
      item.product?.images?.[0]?.mediaAsset?.smallUrl ||
      item.product?.images?.[0]?.mediaAsset?.url;
    if (apiProductImg) return apiProductImg;

    if (item.product?.id && item.selectedVariation?.id) {
      const cartVariant = imageMap[`${item.product.id}-${item.selectedVariation.id}`];
      if (cartVariant) return cartVariant;
    }

    if (item.product?.id) {
      const cartProduct = imageMap[`${item.product.id}`];
      if (cartProduct) return cartProduct;
    }

    return '/images/image_placeholder.png';
  };

  return { getImage, imageMap };
}
