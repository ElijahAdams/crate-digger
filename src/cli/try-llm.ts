import { getClient, getModel } from '../core/llm';

/** Smoke test: one tiny request to confirm the key and model work. */
async function main(): Promise<void> {
  const response = await getClient().messages.create({
    model: getModel(),
    max_tokens: 1000,
    messages: [{ role: 'user', content: 'Reply with exactly: crate-digger ok' }]
  });

  for (const block of response.content) {
    if (block.type === 'text') console.log(block.text);
  }
  const { input_tokens, output_tokens } = response.usage;
  console.log(`model: ${response.model}, tokens input: ${input_tokens}, output: /${output_tokens}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
