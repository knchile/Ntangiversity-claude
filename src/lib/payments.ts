import { prisma } from "@/lib/db";

export async function computeDiscountedPrice(basePrice: number, couponCode?: string | null) {
  if (!couponCode) return { amount: basePrice, coupon: null as null | { code: string } };
  const coupon = await prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });
  if (!coupon || !coupon.active) return { amount: basePrice, coupon: null };
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return { amount: basePrice, coupon: null };
  if (coupon.usageLimit && coupon.timesUsed >= coupon.usageLimit) return { amount: basePrice, coupon: null };

  const amount =
    coupon.discountType === "percentage"
      ? Math.max(0, basePrice - (basePrice * coupon.discountValue) / 100)
      : Math.max(0, basePrice - coupon.discountValue);

  return { amount: Math.round(amount * 100) / 100, coupon: { code: coupon.code } };
}
