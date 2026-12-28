import type { Metadata } from 'next';
import { AskPage } from './AskPage';

export default async function ({ params }: { params: Promise<{ websiteId: string }> }) {
  const { websiteId } = await params;

  return <AskPage websiteId={websiteId} />;
}

export const metadata: Metadata = {
  title: 'Ask',
};
