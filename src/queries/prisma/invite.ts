import { createHash, randomBytes } from 'node:crypto';
import { Prisma } from '@/generated/prisma/client';
import { ROLES } from '@/lib/constants';
import { uuid } from '@/lib/crypto';
import prisma from '@/lib/prisma';

const VALID_DAYS = 7;

const hashInviteToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** The token is returned once and only its hash is stored, like a password. */
export async function createInvite(note: string) {
  const token = randomBytes(32).toString('base64url');
  const invite = await prisma.client.invite.create({
    data: {
      id: uuid(),
      note,
      tokenHash: hashInviteToken(token),
      expiresAt: new Date(Date.now() + VALID_DAYS * 24 * 60 * 60 * 1000),
    },
    select: { id: true, note: true, expiresAt: true },
  });

  return { ...invite, token };
}

export async function getOpenInvites() {
  return prisma.client.invite.findMany({
    where: { usedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true, note: true, createdAt: true, expiresAt: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

export async function deleteInvite(inviteId: string) {
  return prisma.client.invite.deleteMany({ where: { id: inviteId, usedAt: null } });
}

export type AcceptInviteResult = 'ok' | 'invalid-invite' | 'username-taken';

/** Uses up the invite and creates the account together, so one link can only make one account. */
export async function acceptInvite(
  token: string,
  user: { username: string; password: string },
): Promise<AcceptInviteResult> {
  try {
    return await (prisma.transaction(async (tx: Prisma.TransactionClient) => {
      const { count } = await tx.invite.updateMany({
        where: { tokenHash: hashInviteToken(token), usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });

      if (!count) {
        return 'invalid-invite';
      }

      // A taken username throws here, which also gives the invite back.
      await tx.user.create({
        data: { id: uuid(), role: ROLES.user, ...user, username: user.username.toLowerCase() },
      });

      return 'ok';
    }) as unknown as Promise<AcceptInviteResult>);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return 'username-taken';
    }

    throw e;
  }
}
