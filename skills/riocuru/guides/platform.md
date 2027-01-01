# Imports and platform APIs

- Import every helper by name from the single entry point: `import { pipe, all, assign, callProp, switchCase, tryCatch, tap } from "riocuru";`. A bundler keeps only the functions imported.
- Prefer native APIs (`new URL`, `URL.canParse`, `Object.fromEntries`, `Temporal`) and `callProp` string methods over regular expressions and `Date`.
- **Return promises, never block ([`riocuru/no-sync`](../references/no-sync.md)).** A synchronous call such as `readFileSync` holds the event loop until it returns. Call the promise API, such as `readFile` from `node:fs/promises`, and return its promise from the stage: `pipe` waits for it.
  - Bad: `readFileSync(path)` → Good: `readFile(path)`
