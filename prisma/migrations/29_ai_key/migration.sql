CREATE TABLE "ai_key" (
  "user_id" UUID NOT NULL PRIMARY KEY REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE,
  "provider" VARCHAR(20) NOT NULL,
  "model" VARCHAR(100) NOT NULL,
  "key_encrypted" TEXT NOT NULL,
  "last4" CHAR(4) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- website.ask_enabled is no longer used. Drop it in a later release: the version running during
-- this deploy still reads it.
