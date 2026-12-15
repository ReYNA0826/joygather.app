-- The Premium gate (billing_has_premium) already accepts environment 'store_sandbox' (a test purchase
-- made through the App Store / Google Play: App Review, TestFlight, Play testers), and the server writes
-- that value, but the column's CHECK still only allowed 'production' and 'sandbox'. Every store test
-- purchase was therefore rejected on write and the buyer was told the subscription could not be verified.
ALTER TABLE public.billing_entitlements DROP CONSTRAINT IF EXISTS billing_entitlements_environment_check;
ALTER TABLE public.billing_entitlements ADD CONSTRAINT billing_entitlements_environment_check
  CHECK (environment IN ('production', 'sandbox', 'store_sandbox'));
