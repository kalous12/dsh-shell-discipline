import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldDeny } from './index.mjs';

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
