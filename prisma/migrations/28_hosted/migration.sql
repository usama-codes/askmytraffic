ALTER TABLE "website" ADD COLUMN "ask_enabled" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "invite" (
  "invite_id" UUID NOT NULL PRIMARY KEY,
  "token_hash" CHAR(64) NOT NULL,
  "note" VARCHAR(100) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "used_at" TIMESTAMPTZ(6)
);
CREATE UNIQUE INDEX "invite_token_hash_key" ON "invite"("token_hash");

CREATE TABLE "rate_limit" (
  "key" VARCHAR(200) NOT NULL PRIMARY KEY,
  "count" INTEGER NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL
);
CREATE INDEX "rate_limit_expires_at_idx" ON "rate_limit"("expires_at");
