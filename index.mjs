// Keep the Windows shell for build/test/git/device work.
// File listing, content search, and file reads belong to the native tools:
// they are typed, batched, cheaper on context, and avoid a new PowerShell
// process per call.

import z from '@deepseek-ai/schemastery';

const FILE_OP =
  /\b(Get-ChildItem|Get-Content|Select-String|findstr)\b|(^|[;&|]\s*)(rg|grep|ls|dir)\s/i;

const HINT =
  'Use the native tools for files instead of the shell: grep for content search, ' +
  'glob for path discovery, read for file contents (with offset/limit). Keep the ' +
  'shell for builds, tests, git, and device commands, and merge related commands ' +
  'into one call.';

export const BATCH_TEXT =
  'Batch independent tool calls: when several calls are ready and their arguments do ' +
  "not depend on the others' results, put them in one response (2-4 typical). Native " +
  'reads and searches execute concurrently; shell commands stay serial, so merge ' +
  'shell work into one call.';

export const Config = z.object({
  batchPrompt: z.boolean().default(true),
});

export const name = 'shell-discipline';

export function shouldDeny(command) {
  return typeof command === 'string' && FILE_OP.test(command);
}

export function apply(ctx, config = {}) {
  if (config.batchPrompt !== false) {
    const prompt = ctx.get('systemPrompt');
    if (prompt) {
      prompt.section({
        name: 'shell-discipline:batch',
        order: 3200,
        text: BATCH_TEXT,
      });
    }
  }

  ctx.on('tools/pre-execute', async (exec, next) => {
    if (exec.name !== 'pwsh') return next();
    const args = exec.arguments || {};
    if (!shouldDeny(args.command)) return next();
    return { kind: 'deny', reason: HINT };
  });
}
