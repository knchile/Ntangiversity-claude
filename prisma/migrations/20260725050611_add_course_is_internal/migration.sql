-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "isInternal" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: the ZMW 2 payment-test course may already exist and be
-- published in this database from earlier real-payment testing — mark it
-- internal so it drops out of public listings without needing a manual step.
UPDATE "Course" SET "isInternal" = true WHERE "slug" = 'payment-test-k2';
