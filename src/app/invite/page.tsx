import type { Metadata } from 'next';
import { InvitePage } from './InvitePage';

export const dynamic = 'force-dynamic';

export default function () {
  return <InvitePage />;
}

export const metadata: Metadata = {
  title: 'Join',
  referrer: 'no-referrer',
};
