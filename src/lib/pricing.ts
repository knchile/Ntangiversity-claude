import { prisma } from "@/lib/db";

/**
 * Single source of truth for Ntangiversity Pro pricing — referenced by the
 * /pro page, the dashboard, and the subscription checkout action so the
 * price only ever needs to change in one place.
 */
export const PRO_MONTHLY_PRICE_ZMW = 500;
export const PRO_ANNUAL_PRICE_ZMW = 5000; // ~2 months free vs. paying monthly

/**
 * Launch-campaign offer: 25% off the monthly plan for anyone who has never
 * subscribed to Pro before, honored for as long as they stay subscribed —
 * not just their first payment. Derived from PRO_MONTHLY_PRICE_ZMW so it
 * stays correct if the base price ever changes. Annual is intentionally
 * untouched — the offer only applies to the monthly plan.
 */
export const PRO_MONTHLY_NEW_SUBSCRIBER_PRICE_ZMW = Math.round(PRO_MONTHLY_PRICE_ZMW * 0.75);

/**
 * What a given user should actually be charged for the monthly plan right
 * now. Someone with no Subscription row yet is a genuinely new subscriber
 * and gets the discounted rate. Someone with an existing row keeps
 * whichever rate they were originally locked into — Subscription.priceZmw
 * is set once on create and finalizeSubscription's renewal path never
 * updates it, so a discounted subscriber's rate survives every future
 * renewal automatically, and a pre-campaign full-price subscriber never
 * retroactively gets a discount they didn't sign up for.
 */
export async function getMonthlyProPriceForUser(userId: string): Promise<number> {
  const existing = await prisma.subscription.findUnique({ where: { userId } });
  if (!existing) return PRO_MONTHLY_NEW_SUBSCRIBER_PRICE_ZMW;
  return existing.priceZmw === PRO_MONTHLY_NEW_SUBSCRIBER_PRICE_ZMW
    ? PRO_MONTHLY_NEW_SUBSCRIBER_PRICE_ZMW
    : PRO_MONTHLY_PRICE_ZMW;
}
