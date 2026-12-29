import { type AiConnection, getAppConnection } from '@/lib/ask/provider';
import { AI_SERVICES, type AiKeyInfo, type AiService } from '@/lib/ask/services';
import { decrypt, encrypt, secret } from '@/lib/crypto';
import { isHosted } from '@/lib/hosted';
import prisma from '@/lib/prisma';

const INFO = { provider: true, model: true, last4: true };

export async function getAiKeyInfo(userId: string) {
  return prisma.client.aiKey.findUnique({
    where: { userId },
    select: INFO,
  }) as Promise<AiKeyInfo | null>;
}

export async function saveAiKey(
  userId: string,
  { provider, model, key }: { provider: AiService; model: string; key: string },
) {
  const data = {
    provider,
    model,
    keyEncrypted: encrypt(key, secret()),
    last4: key.slice(-4),
    createdAt: new Date(),
  };

  return prisma.client.aiKey.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
    select: INFO,
  });
}

export async function deleteAiKey(userId: string) {
  return prisma.client.aiKey.deleteMany({ where: { userId } });
}

/** On a shared copy each person pays for their own questions, so the app's key is never used. */
export async function getConnection(userId: string): Promise<AiConnection | null> {
  if (!isHosted()) {
    return getAppConnection();
  }

  const saved = await prisma.client.aiKey.findUnique({ where: { userId } });
  const service = AI_SERVICES[saved?.provider as AiService];

  if (!service) {
    return null;
  }

  return {
    baseUrl: service.baseUrl,
    model: saved.model,
    key: decrypt(saved.keyEncrypted, secret()),
  };
}
