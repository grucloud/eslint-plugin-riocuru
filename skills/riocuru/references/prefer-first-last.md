# Select the first or last element (`riocuru/prefer-first-last`)

Use the named selector when the intent is to take the first or last element of a sequence.

```js
import { first, last } from "riocuru";
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(f, get(0), g)` | `pipe(f, first, g)` |
| `pipe(f, callProp("at", 0))` | `pipe(f, first)` |
| `pipe(f, callProp("at", -1))` | `pipe(f, last)` |
| `map(xs => xs[0])` | `map(first)` |
| `map(xs => xs[xs.length - 1])` | `map(last)` |

## Why this rule exists

A named stage describes which element the caller needs. It removes a wrapper function and the repeated receiver in length arithmetic. In a pipeline, the stage between parsing and selection is also a convenient place to inspect the full sequence when the selected value is unexpected.

## First configured administrator

The seed uses the first address in the ordered list of admin emails. An empty list yields `undefined`.

**Bad**

```js
const seedOwner = pipe(get("authConfig.admins"), get(0));
```

**Good**

```js
const seedOwner = pipe(get("authConfig.admins"), first);
```

## Module name from an import path

For `riocuru/lib/first.js`, select the filename, then the part before its extension.

**Bad**

```js
const moduleName = pipe(callProp("split", "/"), callProp("at", -1), callProp("split", "."), get(0));
```

**Good**

```js
const moduleName = pipe(callProp("split", "/"), last, callProp("split", "."), first);
```

## Most recent event in each ordered history

**Bad**

```js
const latestEvents = map(history => history.at(-1));
```

**Good**

```js
const latestEvents = map(last);
```

## Limits

The rule also recognizes `get("0")`, `get([0])`, and direct calls to `.at(0)` and `.at(-1)`. It leaves ordinary bracket reads and writes, dynamic offsets, nested paths and explicit defaults alone.

- Keep `get(0, fallback)` when a missing element needs a default.
- Keep `get(-1)` when the key is literally `-1`. It does not index from the end.
- Both selectors return `undefined` for nullish input. Direct indexing may throw, and a custom `.at()` method may implement different behavior.

It leaves `xs.filter(p).at(0)` and `xs.filter(p).at(-1)` to [`riocuru/prefer-find`](prefer-find.md), which suggests `find(p)` and `findLast(p)` respectively.

The rule reports suggestions without automatically changing code or imports.
