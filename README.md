# dsh-shell-discipline

Windows-first shell discipline for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).
It rejects PowerShell commands that list, search, or read files, and points the
model at the native `grep` / `glob` / `read` tools instead. The shell stays for
builds, tests, git, and device work.

## Why

On Windows every shell call starts a fresh PowerShell process. Measured on a
Windows 11 host (PowerShell 7.7.1): ~330 ms startup per call, plus the DSH
subprocess runner overhead. Using `Get-ChildItem` / `Select-String` /
`Get-Content` for file work therefore costs a process per inspection, returns
untyped text, and inflates context. In a real architecture-review session the
same task used 22 such shell calls (60 s); switching to the native tools cut it
to 3 shell calls while producing far more `path:line` evidence.

The rule is deterministic: it reads the command string only. It never asks a
model, and it never blocks `git` / `python` / `cmake` style workloads.

## Behavior

| Command pattern | Decision |
|---|---|
| `Get-ChildItem`, `Get-Content`, `Select-String`, `findstr` anywhere | deny |
| a segment starting with `rg`, `grep`, `ls`, or `dir` | deny |
| `git`, `python`, `cmake`, `ninja`, `npm`, device commands, `Get-Process`, … | allow |
| `git grep`, `git log --grep=…` | allow |

A denied call returns a normal tool error telling the model which native tool
to use. It does not fail the turn.

## Install

From npm (after publishing):

```sh
dsh plugin --profile desktop add dsh-shell-discipline
```

From this repository, pinned to a commit:

```sh
dsh plugin --profile desktop add "git+https://github.com/kalous12/dsh-shell-discipline#<commit>"
```

From a local checkout while developing:

```sh
dsh plugin --profile desktop add .
```

Restart DSH after installing. Disable or remove the bundle to stop enforcing;
the `pwsh` tool itself is untouched.

## Scope

- Only the `pwsh` tool is inspected. `bash`, `run_command`, and third-party
  shell tools are left alone.
- The plugin adds no tools, no prompt tokens, and no model calls.
- It is a host-only bundle: no client UI, no settings, no storage.

## Development

```sh
npm test
```

`shouldDeny()` is exported for tests; the Cordis entry is `apply(ctx)`.
