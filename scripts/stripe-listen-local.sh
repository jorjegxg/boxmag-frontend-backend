#!/bin/bash
# Local dev only: forward Stripe test webhooks to the local backend, using the
# STRIPE_SECRET_KEY from the root .env (so the CLI listens on the same Stripe
# account the backend creates sessions in, whatever account `stripe login` used).
#   bash scripts/stripe-listen-local.sh                -> forwards events (keep it running)
#   bash scripts/stripe-listen-local.sh --print-secret -> prints the whsec_ for STRIPE_WEBHOOK_SECRET
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STRIPE_BIN="${STRIPE_BIN:-$(command -v stripe || echo "$HOME/.stripe/bin/stripe")}"
KEY="$(grep -E '^STRIPE_SECRET_KEY=' "$ROOT/.env" | cut -d= -f2-)"
case "$KEY" in
  sk_test_*|rk_test_*) ;;
  *) echo "STRIPE_SECRET_KEY in .env must be a test key (sk_test_...)" >&2; exit 1 ;;
esac
EVENTS="checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired"
if [ "${1:-}" = "--print-secret" ]; then
  exec "$STRIPE_BIN" listen --api-key "$KEY" --print-secret
fi
exec "$STRIPE_BIN" listen --api-key "$KEY" --events "$EVENTS" \
  --forward-to "localhost:${PORT:-3005}/api/payments/webhook"
