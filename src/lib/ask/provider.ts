/** Any OpenAI-compatible chat endpoint: Gemini, Groq, OpenRouter, OpenAI, Ollama… */

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

export interface ChatTool {
  type: 'function';
  function: { name: string; description: string; parameters: unknown };
}

export type Chat = (messages: ChatMessage[], tools: ChatTool[]) => Promise<ChatMessage>;

export type AiErrorCode = 'ai-not-configured' | 'ai-busy' | 'ai-rejected' | 'ai-unavailable';

export class AiError extends Error {
  constructor(
    readonly code: AiErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/** Hosted models are often overloaded for a moment, so a 503 is worth one more try. */
const RETRY_DELAY = 1500;

const TIMEOUT = Number(process.env.AI_TIMEOUT_MS) || 60_000;

export interface AiConnection {
  baseUrl: string;
  model: string;
  key?: string;
}

/** The connection set for the whole app, used on private copies. */
export function getAppConnection(): AiConnection | null {
  const { AI_BASE_URL: baseUrl, AI_MODEL: model, AI_API_KEY: key } = process.env;

  return baseUrl && model ? { baseUrl, model, key } : null;
}

export function isAiEnabled() {
  return !!getAppConnection();
}

/** `cancelled` stops the call when the person who asked has left, so it does not use up budget. */
export const createChat =
  (cancelled?: AbortSignal, connection = getAppConnection()): Chat =>
  async (messages, tools) => {
    if (!connection) {
      throw new AiError('ai-not-configured', 'No AI model is connected yet.');
    }

    let response: Response;
    const signal = AbortSignal.any([
      AbortSignal.timeout(TIMEOUT),
      ...(cancelled ? [cancelled] : []),
    ]);
    const send = () =>
      fetch(`${connection.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(connection.key ? { authorization: `Bearer ${connection.key}` } : {}),
        },
        body: JSON.stringify({
          model: connection.model,
          messages,
          ...(tools.length ? { tools } : {}),
        }),
        signal,
      });

    try {
      response = await send();

      if (response.status === 503) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
        response = await send();
      }
    } catch {
      throw new AiError('ai-unavailable', 'The AI model did not respond. Try again in a moment.');
    }

    if (!response.ok) {
      // The body can echo the request, so log only the status.
      console.error(`AI provider returned ${response.status}`);

      if (response.status === 429) {
        throw new AiError('ai-busy', 'The AI model is over its limit. Try again in a minute.');
      }

      if ([400, 401, 403, 404].includes(response.status)) {
        throw new AiError(
          'ai-rejected',
          'The AI service rejected the request. Check the key and model.',
        );
      }

      throw new AiError('ai-unavailable', 'The AI model had a problem. Try again in a moment.');
    }

    const message = (await response.json().catch(() => null))?.choices?.[0]?.message;

    if (!message) {
      throw new AiError('ai-unavailable', 'The AI model sent an empty reply. Try again.');
    }

    return message;
  };
