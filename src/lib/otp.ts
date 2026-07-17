import { prisma } from "@/lib/db";
import { randomOtp } from "@/lib/auth";

/**
 * Issues a one-time code and stores it. In production this is the point where
 * a WhatsApp Business API / SMS gateway call would fire (see notify.ts for the
 * same pattern on the notifications side). Since no such provider is wired up
 * yet, the code is returned to the caller so the UI can display it directly —
 * clearly labeled as a dev stand-in, never hidden as if it were really sent.
 */
export async function issueOtp(phone: string, purpose: "signup" | "login" | "reset") {
  const code = randomOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await prisma.otpCode.create({ data: { phone, code, purpose, expiresAt } });
  return code;
}

export async function verifyOtp(phone: string, code: string, purpose: "signup" | "login" | "reset") {
  const otp = await prisma.otpCode.findFirst({
    where: { phone, code, purpose, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!otp) return false;
  await prisma.otpCode.update({ where: { id: otp.id }, data: { usedAt: new Date() } });
  return true;
}
