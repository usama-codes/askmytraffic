'use client';
import { Button, Column, Row, Text } from '@umami/react-zen';
import { useState } from 'react';
import { WebsiteControls } from '@/app/(main)/websites/[websiteId]/WebsiteControls';
import { Panel } from '@/components/common/Panel';
import { useApi, useConfig, useDateRange, useShare, useTimezone } from '@/components/hooks';
import type { AskResult } from '@/lib/ask/agent';
import { Answer } from './Answer';
import styles from './Ask.module.css';
import { AskKeyForm, AskKeyInfo, useAiKey } from './AskKey';
import { ExampleAnswers } from './ExampleAnswers';
import { WhatChanged } from './WhatChanged';

const SUGGESTIONS = [
  'Why did my traffic change?',
  'Which pages should I improve first?',
  'Where do my best visitors come from?',
  'What was my busiest day?',
];

const MAX_LENGTH = 500;
const HISTORY = 3;

interface Turn extends AskResult {
  question: string;
}

export function AskPage({ websiteId }: { websiteId: string }) {
  const isShared = !!useShare();
  const { aiEnabled: appAiEnabled, demo, hosted } = useConfig();
  const {
    data: aiKey,
    isLoading: isKeyLoading,
    refetch: refetchKey,
  } = useAiKey(hosted && !isShared);
  const aiEnabled = hosted ? !!aiKey : appAiEnabled;
  const { post, useMutation } = useApi();
  const { timezone } = useTimezone();
  const { dateRange } = useDateRange({ timezone });
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const startAt = +dateRange.startDate;
  const endAt = +dateRange.endDate;

  const { mutate, isPending, error, variables } = useMutation<AskResult, Error, string>({
    mutationFn: text =>
      post(`/websites/${websiteId}/ask`, {
        question: text,
        startAt,
        endAt,
        timezone,
        history: turns
          .slice(0, HISTORY)
          .reverse()
          .map(turn => ({ question: turn.question, answer: turn.answer.slice(0, 4000) })),
      }),
    onSuccess: (result, text) => {
      setTurns(current => [{ question: text, ...result }, ...current]);
      setQuestion('');
    },
  });

  const submit = (text: string) => {
    const value = text.trim();

    if (value.length > 1 && !isPending) {
      mutate(value);
    }
  };

  // Questions cost the owner money, so share links only get the summary.
  if (isShared) {
    return (
      <Column gap>
        <WebsiteControls websiteId={websiteId} allowFilter={false} />
        <Panel>
          <WhatChanged websiteId={websiteId} startAt={startAt} endAt={endAt} />
        </Panel>
        {demo && <ExampleAnswers />}
      </Column>
    );
  }

  if (hosted && !aiKey) {
    return (
      <Column gap>
        <WebsiteControls websiteId={websiteId} allowFilter={false} />
        {!isKeyLoading && <AskKeyForm onSave={refetchKey} />}
        <Panel>
          <WhatChanged websiteId={websiteId} startAt={startAt} endAt={endAt} />
        </Panel>
      </Column>
    );
  }

  return (
    <Column gap>
      <WebsiteControls websiteId={websiteId} allowFilter={false} />
      <Panel>
        <form
          className={styles.form}
          onSubmit={event => {
            event.preventDefault();
            submit(question);
          }}
        >
          <label htmlFor="ask-question" className={styles.label}>
            Ask about this website
          </label>
          <div className={styles.field}>
            <input
              id="ask-question"
              className={styles.input}
              value={question}
              maxLength={MAX_LENGTH}
              disabled={!aiEnabled}
              autoComplete="off"
              placeholder={aiEnabled ? 'Why did traffic drop on Tuesday?' : ''}
              onChange={event => setQuestion(event.target.value)}
            />
            <Button
              type="submit"
              variant="primary"
              isDisabled={!aiEnabled || isPending || question.trim().length < 2}
            >
              {isPending ? 'Looking…' : 'Ask'}
            </Button>
          </div>
        </form>
        {aiEnabled ? (
          <Row gap="2" wrap="wrap">
            {SUGGESTIONS.map(text => (
              <Button key={text} size="sm" isDisabled={isPending} onPress={() => submit(text)}>
                {text}
              </Button>
            ))}
          </Row>
        ) : (
          <Text color="muted">
            Connect an AI model to ask questions. Set AI_BASE_URL, AI_MODEL and AI_API_KEY, then
            restart. The summary below works without one.
          </Text>
        )}
        {hosted && aiKey && <AskKeyInfo info={aiKey} onRemove={refetchKey} />}
        <div role="status">
          {isPending && <Text color="muted">Checking the data for “{variables}”</Text>}
        </div>
        {error && !isPending && (
          <div role="alert" className={styles.error}>
            {error.message || 'That did not work. Try again.'}
          </div>
        )}
      </Panel>
      {turns.map((turn, index) => (
        <Panel key={turns.length - index}>
          <Answer {...turn} />
        </Panel>
      ))}
      <Panel>
        <WhatChanged websiteId={websiteId} startAt={startAt} endAt={endAt} />
      </Panel>
    </Column>
  );
}
