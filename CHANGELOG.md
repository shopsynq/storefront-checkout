# Changelog

All notable changes to `@shopsynq/storefront-checkout` will be documented in this file.

This project adheres to [Semantic Versioning](https://semver.org/).

---

## [0.1.0] - 2026-06-23

### Added

- `CheckoutFlow` — multi-step checkout (cart, address, payment, confirmation)
- `CheckoutProvider` — checkout settings, auth gate, catalogue mode, analytics and extensibility hooks
- `CheckoutNavigationProvider` — router injection for Next.js and React Router
- Partial COD (advance + balance display)
- Razorpay payment with verify + payment-status polling
- `isCheckoutBlocked` auth gate from storefront auth settings
- Digital-only carts skip the address step
- Customer discount coupon handling in order preview
- Indian state dropdown for GST compliance
- Bundled `styles.css` export for checkout UI primitives
- Extensibility: `serializeCartItem`, `renderOrderLineExtra`

### Peer dependencies

- Requires `@shopsynq/storefront-sdk` >= 0.2.3
