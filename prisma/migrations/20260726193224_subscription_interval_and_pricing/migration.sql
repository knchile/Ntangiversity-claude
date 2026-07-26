-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "subscriptionInterval" TEXT;

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN     "interval" TEXT NOT NULL DEFAULT 'monthly';
