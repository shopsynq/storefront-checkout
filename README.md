# @shopsynq/storefront-checkout

Shared checkout UI for [ShopSynq](https://shopsynq.com) storefronts. Works with Next.js, Vite + React Router, and any React 18+ app that uses `@shopsynq/storefront-sdk`.

---

## Installation

```bash
npm install @shopsynq/storefront-checkout @shopsynq/storefront-sdk
```

### Peer dependencies

Install these in your storefront app:

| Package | Purpose |
|---------|---------|
| `@shopsynq/storefront-sdk` | API client and React hooks (>= 0.2.3) |
| `@tanstack/react-query` | SDK hooks |
| `react` | >= 18 |
| `react-hook-form`, `zod`, `@hookform/resolvers` | Checkout forms |
| `lucide-react`, `sonner` | Checkout UI |

```bash
npm install @tanstack/react-query react-hook-form zod @hookform/resolvers lucide-react sonner
```

---

## Quick start

### Next.js (App Router)

```tsx
'use client';

import { useRouter } from 'next/navigation';
import {
  CheckoutFlow,
  CheckoutProvider,
  CheckoutNavigationProvider,
} from '@shopsynq/storefront-checkout';
import '@shopsynq/storefront-checkout/styles.css';

export default function CartPage() {
  const router = useRouter();

  return (
    <CheckoutNavigationProvider navigate={router.push} replace={router.replace}>
      <CheckoutProvider shopPath="/shop">
        <div className="shopsynq-checkout" style={{ ['--checkout-primary' as string]: '#f97316' }}>
          <CheckoutFlow mode="page" route="cart" showAuth />
        </div>
      </CheckoutProvider>
    </CheckoutNavigationProvider>
  );
}
```

Wrap your app root in `ShopsynqProvider` from `@shopsynq/storefront-sdk/react` (see SDK README).

### Vite + React Router

```tsx
import { useNavigate } from 'react-router-dom';
import { CheckoutFlow, CheckoutProvider, CheckoutNavigationProvider } from '@shopsynq/storefront-checkout';
import '@shopsynq/storefront-checkout/styles.css';

export default function CartPage() {
  const navigate = useNavigate();

  return (
    <CheckoutNavigationProvider navigate={(path) => navigate(path)}>
      <CheckoutProvider shopPath="/shop">
        <CheckoutFlow mode="page" route="cart" showAuth />
      </CheckoutProvider>
    </CheckoutNavigationProvider>
  );
}
```

### Layout-level provider (customization / analytics)

```tsx
import { CheckoutProvider } from '@shopsynq/storefront-checkout';

<CheckoutProvider
  shopPath="/shop"
  analytics={{
    onCheckoutStarted: () => {},
    onOrderCompleted: (order) => {},
  }}
  extensibility={{
    serializeCartItem: (item) => ({ customization: item.customization }),
    renderOrderLineExtra: (item) => <span>Custom</span>,
  }}
>
  {children}
</CheckoutProvider>
```

---

## Theming

Import styles once:

```ts
import '@shopsynq/storefront-checkout/styles.css';
```

Override the primary accent:

```css
.shopsynq-checkout {
  --checkout-primary: var(--your-brand-color);
}
```

---

## Local development (package authors)

When developing SDK and checkout together, use `npm link` — do **not** commit `file:` refs to storefront repos.

```bash
# SDK
cd shopsynq-storefront-sdk && npm run build && npm link

# Checkout
cd shopsynq-storefront-checkout
npm link @shopsynq/storefront-sdk
npm run build && npm link

# Storefront under test
cd your-storefront
npm link @shopsynq/storefront-checkout @shopsynq/storefront-sdk
```

Alternative: `npm pack` and install the resulting `.tgz` for one-off testing.

---

## License

MIT
