import { z } from 'zod';
import { parseRequest } from '@/lib/request';
import { notFound, ok, unauthorized } from '@/lib/response';
import { canCreateUser } from '@/permissions';
import { deleteInvite } from '@/queries/prisma';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ inviteId: string }> },
) {
  const { auth, error } = await parseRequest(request);

  if (error) {
    return error();
  }

  if (!(await canCreateUser(auth))) {
    return unauthorized();
  }

  const { inviteId } = await params;

  if (!z.uuid().safeParse(inviteId).success) {
    return notFound();
  }

  await deleteInvite(inviteId);

  return ok();
}
