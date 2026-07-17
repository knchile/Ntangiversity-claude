import { prisma } from "@/lib/db";
import { notify } from "@/lib/notify";

/**
 * Call after any successful payment finalizes. Credits the referrer with a
 * free month of Ntangiversity Pro the first time a referred user completes
 * a paid enrollment — not at signup, since a signup alone isn't the outcome
 * being rewarded.
 */
export async function maybeCreditReferral(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.referredBy) return;

  const successfulPaymentCount = await prisma.payment.count({ where: { userId, status: "successful" } });
  if (successfulPaymentCount !== 1) return; // only the first paid conversion triggers a reward

  const alreadyRewarded = await prisma.referralReward.findFirst({ where: { referredUserPhone: user.phone } });
  if (alreadyRewarded) return;

  const referrer = await prisma.user.findUnique({ where: { referralCode: user.referredBy } });
  if (!referrer) return;

  await prisma.referralReward.create({
    data: { referrerId: referrer.id, referredUserPhone: user.phone, rewardType: "free_month_pro", status: "credited" },
  });

  const existingSub = await prisma.subscription.findUnique({ where: { userId: referrer.id } });
  const base = existingSub && existingSub.currentPeriodEnd > new Date() ? existingSub.currentPeriodEnd : new Date();
  const extended = new Date(base);
  extended.setDate(extended.getDate() + 30);

  await prisma.subscription.upsert({
    where: { userId: referrer.id },
    create: { userId: referrer.id, status: "active", currentPeriodEnd: extended },
    update: { status: "active", currentPeriodEnd: extended },
  });

  await notify({
    userId: referrer.id,
    templateName: "referral_reward",
    body: `${user.fullName} just enrolled using your referral link — you've earned a free month of Ntangiversity Pro!`,
    linkUrl: "/dashboard",
  });
}
