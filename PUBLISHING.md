# Publishing @shopsynq/storefront-checkout

## One-time: GitHub Actions

Add an npm automation token to the repository:

```bash
gh secret set NPM_TOKEN --repo shopsynq/storefront-checkout
# Paste an npm automation token (npmjs.com → Access Tokens → Granular → Publish)
```

Re-run the failed workflow or push a new tag:

```bash
git tag -d v0.1.0 && git push origin :refs/tags/v0.1.0
git tag v0.1.0 && git push origin v0.1.0
```

## Manual publish (2FA)

```bash
npm run build
npm publish --access public --otp=YOUR_6_DIGIT_CODE
```

Verify:

```bash
npm view @shopsynq/storefront-checkout version
```
