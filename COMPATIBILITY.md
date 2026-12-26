# Compatibility and verification

Checked on 2026-12-26.

| Item | Value |
|---|---|
| DSH | 0.3.0-rc.5 (Desktop, Windows 11) |
| Shell | PowerShell 7.7.1 at `C:\Program Files\PowerShell\7\pwsh.exe` |
| Plugin | `dsh-shell-discipline@0.2.0`, host-only bundle |

## What was verified

1. `npm test` passes the deny/allow matrix (PowerShell file listing, search,
   read, and `findstr`/`rg`/`grep`/`ls`/`dir` denied; `git`, `git grep`,
   `python`, `cmake`, `Get-Process` allowed), plus the batching section
   registration and its `batchPrompt: false` toggle.
2. Installed into a live Desktop profile: the row is active and a `pwsh`
   `Get-ChildItem` call is rejected with the redirect message, while
   `git status` and `git grep` succeed.
3. A/B evidence from one architecture-review task on the same model
   (`opendesign/deepseek-v4.1-flash-eco`, `max`): the same review used 22
   shell file calls (60 s of tool time) without the guard and 3 with it, while
   producing more `path:line` citations. This is an observation from one
   session, not a controlled benchmark.

## Known limits

- Only the `pwsh` tool is inspected. Third-party shell tools (`run_command`,
  `win_bash`, …) are left alone.
- The rule is lexical. A command that hides a file operation inside a script
  or a quoted string is not detected; a false positive can be avoided by using
  the native tool.
- `Get-Process`, `Get-CimInstance`, `Test-Path`, and similar non-file-work
  cmdlets are allowed.
