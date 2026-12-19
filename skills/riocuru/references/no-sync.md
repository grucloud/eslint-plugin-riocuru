# Return a promise instead of blocking (`riocuru/no-sync`)

Call the asynchronous version of a function and return its promise to the pipeline, rather than its synchronous `Sync` twin.

## Formal patterns

**Bad**

```js
fSync(a);
```

**Good**

```js
f(a);
```

The rule reports a call `f(...)` or `a.f(...)` whose name is a stem followed by `Sync`, and says what to call instead:

| Call | Instead |
| --- | --- |
| `readFileSync`, `readdirSync`, `statSync`… | `readFile`, `readdir`, `stat`… from `node:fs/promises` |
| `existsSync` | `access` from `node:fs/promises`, which rejects when the path is missing |
| `execSync`, `generateKeyPairSync`, `gzipSync`… | `promisify(exec)`, `promisify(generateKeyPair)`, `promisify(gzip)`…, with `promisify` from `node:util`: their asynchronous version takes a callback |
| any other name | an asynchronous version |

## Why this rule exists

A synchronous call holds the event loop until it returns: a server reading a file with `readFileSync` answers no other request meanwhile. `pipe` waits for a promise returned by a stage, so the promise version drops in without `async` or `await`.

## Real-world example

**Bad**

```js
import { readFileSync } from "node:fs";

const loadConfig = pipe((path) => readFileSync(path, "utf8"), JSON.parse);
```

**Good**

```js
import { readFile } from "node:fs/promises";

const loadConfig = pipe((path) => readFile(path, "utf8"), JSON.parse);
```

## Limits

The rule goes by name. It does not know where a function comes from:

- It reports a function of your own whose name ends in `Sync`. Rename it, or disable the rule on that line.
- It does not report a constructor: `new DatabaseSync(path)` from `node:sqlite`, which has no asynchronous API.
- It does not report a computed call such as `fs[name](path)`.

Some synchronous calls have no promise version: `spawnSync` has `spawn`, which returns a child process to listen to. A short script that runs once and exits may block without harm: disable the rule for that file.
