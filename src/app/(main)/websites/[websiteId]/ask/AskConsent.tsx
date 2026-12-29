import { Button, Heading, Row, Text } from '@umami/react-zen';
import { Panel } from '@/components/common/Panel';
import { useUpdateQuery } from '@/components/hooks';
import styles from './Ask.module.css';

/** On a shared copy, nothing goes to the AI service until the website's owner agrees. */
export function AskConsent({ websiteId }: { websiteId: string }) {
  const { mutate, isPending, error, touch } = useUpdateQuery(`/websites/${websiteId}`);

  return (
    <Panel>
      <Heading size="lg">Ask questions about your visitors</Heading>
      <Text>
        Ask answers questions like “Why did my traffic change?” using Google Gemini. Your questions
        and this website’s totals, page names, referrers and notes are sent to Google, which may use
        them to improve its products. Individual visitors’ records are not sent.
      </Text>
      <Row>
        <Button
          variant="primary"
          isDisabled={isPending}
          onPress={() =>
            mutate({ askEnabled: true }, { onSuccess: () => touch(`website:${websiteId}`) })
          }
        >
          Turn on Ask
        </Button>
      </Row>
      {error && (
        <div role="alert" className={styles.error}>
          {error.message || 'Only someone who can edit this website can turn on Ask.'}
        </div>
      )}
    </Panel>
  );
}

export function AskOffButton({ websiteId }: { websiteId: string }) {
  const { mutate, isPending, error, touch } = useUpdateQuery(`/websites/${websiteId}`);

  return (
    <Row alignItems="center" gap="3" wrap="wrap">
      <Text size="sm" color="muted">
        Questions and totals are sent to Google Gemini.
      </Text>
      <Button
        size="sm"
        isDisabled={isPending}
        onPress={() =>
          mutate({ askEnabled: false }, { onSuccess: () => touch(`website:${websiteId}`) })
        }
      >
        Turn off Ask
      </Button>
      {error && <Text role="alert">Only someone who can edit this website can turn it off.</Text>}
    </Row>
  );
}
