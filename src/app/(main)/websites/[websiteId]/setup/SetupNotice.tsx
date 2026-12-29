import { Row, Text } from '@umami/react-zen';
import { LinkButton } from '@/components/common/LinkButton';
import { Panel } from '@/components/common/Panel';
import { useNavigation, useShare } from '@/components/hooks';
import { useFirstVisit } from './useFirstVisit';

/** Shown until a website records its first visit. */
export function SetupNotice({ websiteId }: { websiteId: string }) {
  const isShared = !!useShare();
  const { renderUrl } = useNavigation();
  const hasVisit = useFirstVisit(websiteId, { enabled: !isShared });

  if (isShared || hasVisit !== false) {
    return null;
  }

  return (
    <Panel>
      <Row alignItems="center" justifyContent="space-between" gap="4" wrap="wrap">
        <Text>No visits yet. Add the tracking code to your website to start counting.</Text>
        <LinkButton variant="primary" href={renderUrl(`/websites/${websiteId}/setup`, false)}>
          Set up
        </LinkButton>
      </Row>
    </Panel>
  );
}
