import { Heading, Text } from '@umami/react-zen';
import { Panel } from '@/components/common/Panel';
import type { AskResult } from '@/lib/ask/agent';
import { Answer } from './Answer';
import examples from './examples.json';

/** Real answers saved from the sample website, so the demo can show Ask without an AI key. */
export function ExampleAnswers() {
  return (
    <Panel>
      <Heading size="lg">Ask: example answers</Heading>
      <Text color="muted">
        Saved from an earlier version of this sample website, so the figures differ from the ones
        above. With an account you can ask your own questions.
      </Text>
      {(examples as (AskResult & { question: string })[]).map(example => (
        <Answer key={example.question} {...example} />
      ))}
    </Panel>
  );
}
