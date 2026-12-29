/** Services people can use with their own key. A fixed list, so the server only calls these. */
export const AI_SERVICES = {
  gemini: {
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyUrl: 'https://aistudio.google.com/apikey',
    model: 'gemini-flash-lite-latest',
  },
  openai: {
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    keyUrl: 'https://platform.openai.com/api-keys',
    model: '',
  },
  openrouter: {
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    keyUrl: 'https://openrouter.ai/settings/keys',
    model: '',
  },
} as const;

export type AiService = keyof typeof AI_SERVICES;

/** What the browser may know about a saved key. */
export interface AiKeyInfo {
  provider: AiService;
  model: string;
  last4: string;
}
