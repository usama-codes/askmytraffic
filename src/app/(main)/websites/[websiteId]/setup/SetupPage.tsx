'use client';
import { Column, Heading, Text } from '@umami/react-zen';
import { LinkButton } from '@/components/common/LinkButton';
import { Panel } from '@/components/common/Panel';
import { useNavigation, useWebsite } from '@/components/hooks';
import { WebsiteTrackingCode } from '../settings/WebsiteTrackingCode';
import { useFirstVisit } from './useFirstVisit';

export function SetupPage({ websiteId }: { websiteId: string }) {
  const website = useWebsite();
  const { renderUrl } = useNavigation();
  const hasVisit = useFirstVisit(websiteId, { poll: true });

  return (
    <Column gap style={{ maxWidth: 760 }}>
      <Panel>
        <Heading size="lg">1. Copy this line of code</Heading>
        <WebsiteTrackingCode websiteId={websiteId} showHeader={false} />
      </Panel>
      <Panel>
        <Heading size="lg">2. Add it to every page</Heading>
        <Text>
          Paste it between <code>&lt;head&gt;</code> and <code>&lt;/head&gt;</code> in your
          website’s code, then publish your website.
        </Text>
        <Text color="muted">
          WordPress, Shopify, Wix and similar: look for “custom code” or “header scripts” in the
          settings. Next.js: add it to your root layout.
        </Text>
      </Panel>
      <Panel>
        <Heading size="lg">3. Visit your website</Heading>
        <Column role="status" gap="3" alignItems="flex-start">
          {hasVisit ? (
            <>
              <Text weight="bold">We received your first visit. You’re all set.</Text>
              <LinkButton variant="primary" href={renderUrl(`/websites/${websiteId}`, false)}>
                See your visitors
              </LinkButton>
            </>
          ) : (
            <Text>
              Open {website?.domain || 'your website'} in another tab. This page updates by itself
              when the visit arrives.
            </Text>
          )}
        </Column>
        {!hasVisit && (
          <Text color="muted">
            Nothing after a minute? Ad blockers can stop the visit from being counted, so try a
            browser without one. Also check that your website has finished publishing.
          </Text>
        )}
      </Panel>
    </Column>
  );
}
