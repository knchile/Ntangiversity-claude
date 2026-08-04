-- Data-only migration, no schema change.
--
-- Signup no longer requires OTP/email verification (it was blocking every
-- new signup during Brevo outages). Any accounts already stuck at
-- pending_verification from before this change are activated here so real
-- users who signed up during an outage aren't left locked out — they don't
-- need to do anything, this runs automatically on deploy.
UPDATE "User" SET status = 'active' WHERE status = 'pending_verification';
