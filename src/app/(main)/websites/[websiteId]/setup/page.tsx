import type { Metadata } from 'next';
import { SetupPage } from './SetupPage';

export default async function ({ params }: { params: Promise<{ websiteId: string }> }) {
  const { websiteId } = await params;

  return <SetupPage websiteId={websiteId} />;
}

export const metadata: Metadata = {
  title: 'Set up',
};
