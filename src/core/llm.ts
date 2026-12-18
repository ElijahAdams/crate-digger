import Anthropic from '@anthropic-ai/sdk';
import { buildUserMessage, SuggestionSchema, SYSTEM_RULES, type Suggestion } from './prompt';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { Track } from './types';
import { styleText } from 'node:util';
import type { FeaturePercentiles } from './recommend';

/** Default model for suggestions. Override with CRATE_MODEL in .env (e.g. claude-haiku-5-5). */
const DEFAULT_MODEL = 'claude-opus-5-5';

let client: Anthropic | undefined;
/** Key handed in by the desktop app (from its saved settings). Wins over .env when set. */
let appApiKey: string | undefined;

/**
 * Sets the API key to use from now on, e.g. after the user saves it in the app.
 * Clears the cached client so the next call is made with the new key.
 * @param key - The user's Anthropic API key, or undefined to fall back to .env.
 */
export function setApiKey(key: string | undefined): void {
  appApiKey = key;
  client = undefined;
}

/**
 * Loads .env into process.env once. Missing .env is fine (real env vars still work).
 */
function loadEnv(): void {
  try {
    process.loadEnvFile();
  } catch {
    console.log('No env file. Relying on variables already in the environment');
  }
}

/**
 * Returns the model id to use for suggestions.
 * @returns CRATE_MODEL if set, otherwise DEFAULT_MODEL.
 */
export function getModel(): string {
  loadEnv();
  return process.env.CRATE_MODEL ?? DEFAULT_MODEL;
}

/**
 * Returns a shared Anthropic client. Uses the key from setApiKey (the desktop app),
 * otherwise TEST_ANTHROPIC_API_KEY from .env (the CLI).
 * The key is passed explicitly so the SDK never falls back to ANTHROPIC_API_KEY.
 * @returns The client, created on first call.
 * @throws If neither key is set.
 */
export function getClient(): Anthropic {
  if (client) return client;
  loadEnv();
  const apiKey = appApiKey ?? process.env.TEST_ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('No API key. Add one in the app, or TEST_ANTHROPIC_API_KEY in .env.');
  }
  client = new Anthropic({ apiKey });
  return client;
}

export async function suggestNext(
  current: Track,
  candidates: Track[],
  percentiles: Map<string, FeaturePercentiles>,
  vibe?: string
): Promise<Suggestion | null> {
  const messages: Anthropic.MessageParam[] = buildUserMessage(
    current,
    candidates,
    percentiles,
    vibe
  );

  const response = await getClient().messages.parse({
    model: getModel(),
    max_tokens: 16000,
    messages,
    output_config: { format: zodOutputFormat(SuggestionSchema), effort: 'low' },
    system: SYSTEM_RULES
  });

  for (const block of response.content) {
    if (block.type === 'text')
      console.log(styleText('dim', `\n Raw Model response: ${block.text}`));
  }
  const { input_tokens, output_tokens } = response.usage;
  console.log(
    styleText(
      'yellow',
      `model: ${response.model}, tokens input: ${input_tokens}, output: ${output_tokens} \n`
    )
  );

  if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
    console.log(
      styleText('red', `Model cannot complete suggestion due to ${response.stop_reason}`)
    );
    return null;
  }
  return response.parsed_output;
}
