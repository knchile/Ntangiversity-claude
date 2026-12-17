-- Records the client IP at signup so signupAction can limit how many
-- accounts one IP creates per hour (bot-signup protection). Nullable:
-- existing accounts simply have no IP on record.
ALTER TABLE "User" ADD COLUMN "signupIp" TEXT;

CREATE INDEX "User_signupIp_createdAt_idx" ON "User"("signupIp", "createdAt");
