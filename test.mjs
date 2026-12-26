import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, BATCH_TEXT, shouldDeny } from './index.mjs';

function fakeCtx() {
  const sections = [];
  const hooks = [];
  return {
    ctx: {
      get: (name) =>
        name === 'systemPrompt'
          ? { section: (section) => { sections.push(section); return () => {}; } }
          : undefined,
      on: (event, hook) => hooks.push(hook),
    },
    sections,
    hooks,
  };
}

test('denies PowerShell file listing, search, and reads', () => {
  for (const command of [
    'Get-ChildItem -Recurse -File firmware/src',
    'Get-Content docs/README.md -TotalCount 20',
    'Select-String -Path src/*.c -Pattern TODO',
    'findstr /s /i TODO src\\*.c',
    'rg TODO firmware/src',
    'grep -r TODO firmware/src',
    'ls firmware/src',
    'dir C:\\repo',
    'git status; Get-ChildItem .',
  ]) {
    assert.equal(shouldDeny(command), true, command);
  }
});

test('allows shell work that is not file access', () => {
  for (const command of [
    'git status --short',
    'git log --grep=lock',
    'git grep -n bp_errno -- firmware/src',
    'python tools/ci.py layers',
    'python -c "import json;print(1)"',
    'cmake --build firmware/build',
    '$PSVersionTable.PSVersion.ToString()',
    'Get-Process pwsh',
  ]) {
    assert.equal(shouldDeny(command), false, command);
  }
});

test('registers the batching section by default and honors batchPrompt:false', () => {
  const a = fakeCtx();
  apply(a.ctx, {});
  assert.equal(a.sections.length, 1);
  assert.equal(a.sections[0].name, 'shell-discipline:batch');
  assert.equal(a.sections[0].order, 3200);
  assert.equal(a.sections[0].text, BATCH_TEXT);
  assert.match(BATCH_TEXT, /one response/);

  const b = fakeCtx();
  apply(b.ctx, { batchPrompt: false });
  assert.equal(b.sections.length, 0);
  assert.equal(b.hooks.length, 1);
});

test('guard denies file work and passes everything else', async () => {
  const fake = fakeCtx();
  apply(fake.ctx, {});
  const hook = fake.hooks[0];

  let continued = false;
  const next = async () => { continued = true; return { kind: 'continue' }; };

  const denied = await hook({ name: 'pwsh', arguments: { command: 'Get-ChildItem .' } }, next);
  assert.equal(denied.kind, 'deny');
  assert.equal(continued, false);

  continued = false;
  await hook({ name: 'pwsh', arguments: { command: 'git status --short' } }, next);
  assert.equal(continued, true);

  continued = false;
  await hook({ name: 'bash', arguments: { command: 'ls' } }, next);
  assert.equal(continued, true);
});
