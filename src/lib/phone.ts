/**
 * Normalizes a Zambian mobile number to the "2609XXXXXXXX" MSISDN format
 * both Astragate and WhatsApp's Cloud API expect — no leading "+", no
 * leading "0". Users enter their number however they like (0964490577,
 * +260964490577, 260964490577) since that's also how it's stored on
 * signup; this is the one place it gets normalized before being sent to
 * an external API.
 */
export function normalizeZambianMsisdn(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("260")) return digits;
  if (digits.startsWith("0")) return `260${digits.slice(1)}`;
  return digits;
}
