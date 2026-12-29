import { Button, Heading, Row, Text } from '@umami/react-zen';
import { type FormEvent, useState } from 'react';
import { Panel } from '@/components/common/Panel';
import { useApi } from '@/components/hooks';
import { AI_SERVICES, type AiKeyInfo, type AiService } from '@/lib/ask/services';
import styles from './Ask.module.css';

const QUERY_KEY = ['ai-key'];

export function useAiKey(enabled: boolean) {
  const { get, useQuery } = useApi();

  return useQuery<AiKeyInfo | null>({
    queryKey: QUERY_KEY,
    queryFn: () => get('/me/ai-key'),
    enabled,
  });
}

export function AskKeyForm({ onSave }: { onSave: () => void }) {
  const { post, useMutation } = useApi();
  const [provider, setProvider] = useState<AiService>('gemini');
  const [model, setModel] = useState<string>(AI_SERVICES.gemini.model);
  const [key, setKey] = useState('');
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => post('/me/ai-key', { provider, model, key }),
    onSuccess: onSave,
  });
  const service = AI_SERVICES[provider];

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    mutate();
  };

  return (
    <Panel>
      <Heading size="lg">Add your AI key to use Ask</Heading>
      <Text>
        Ask answers questions like “Why did my traffic change?”. It uses an AI service with your own
        key, so you control the cost. Google Gemini has a free plan.
      </Text>
      <form className={styles.keyForm} onSubmit={handleSubmit}>
        <label>
          AI service
          <select
            className={styles.input}
            value={provider}
            onChange={event => {
              const value = event.target.value as AiService;

              setProvider(value);
              setModel(AI_SERVICES[value].model);
              setKey('');
            }}
          >
            {Object.entries(AI_SERVICES).map(([id, { name }]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Model
          <input
            className={styles.input}
            value={model}
            onChange={event => setModel(event.target.value)}
            placeholder={`Model name from ${service.name}`}
            autoComplete="off"
            spellCheck={false}
            maxLength={100}
            required
          />
        </label>
        <label>
          Key
          <input
            className={styles.input}
            type="password"
            value={key}
            onChange={event => setKey(event.target.value)}
            autoComplete="new-password"
            minLength={10}
            maxLength={300}
            required
          />
        </label>
        <a href={service.keyUrl} target="_blank" rel="noreferrer">
          Get a key from {service.name}
        </a>
        <Text size="sm" color="muted">
          Your questions and this website’s totals, page names, referrers and notes will be sent to{' '}
          {service.name}. Free plans may use them to improve their products. We store your key
          encrypted and never show it again.
        </Text>
        {error && (
          <div role="alert" className={styles.error}>
            {error.message || 'That did not work. Check the key and model.'}
          </div>
        )}
        <Row>
          <Button type="submit" variant="primary" isDisabled={isPending}>
            {isPending ? 'Testing the key…' : 'Save key'}
          </Button>
        </Row>
      </form>
    </Panel>
  );
}

export function AskKeyInfo({ info, onRemove }: { info: AiKeyInfo; onRemove: () => void }) {
  const { del, useMutation } = useApi();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => del('/me/ai-key'),
    onSuccess: onRemove,
  });

  return (
    <Row alignItems="center" gap="3" wrap="wrap">
      <Text size="sm" color="muted">
        Using your {AI_SERVICES[info.provider].name} key ending in {info.last4}.
      </Text>
      <Button size="sm" isDisabled={isPending} onPress={() => mutate()}>
        Remove key
      </Button>
      {error && <Text role="alert">The key was not removed. Try again.</Text>}
    </Row>
  );
}
