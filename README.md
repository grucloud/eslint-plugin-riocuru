# @grucloud/eslint-plugin-rubico

ESLint rules for writing data-first JavaScript with [Rubico](https://rubico.land/) pipelines, aligned with the GruCloud Rubico style guide.

## Install

```sh
pnpm add -D @grucloud/eslint-plugin-rubico eslint
```

## Usage (ESLint 9+ Flat Config)

```js
// eslint.config.js
import rubico from "@grucloud/eslint-plugin-rubico";

export default [
  ...rubico.configs.recommended,
];
```

## Rules (`rubico/recommended`)

| Rule | Description | Example caught | Preferred |
| --- | --- | --- | --- |
| `rubico/no-eager-computed-pipe` | Disallow computed, indexed, interpolated, or `undefined` inputs in eager `pipe(data, [...])` (exempts `Promise.resolve(...)`) | `pipe(fetch(url), [callProp("json")])` | `pipe(url, [fetch, callProp("json")])` |
| `rubico/no-data-last-combinator` | Disallow data-last calls to Rubico combinators (`fn(cfg)(data)`) while allowing zero-arg `pipe([...])()` | `switchCase([...])(data)` | `pipe(data, [switchCase([...])])` |
| `rubico/no-object-assign-mutation` | Disallow in-place `Object.assign(target, ...)` mutation (except `new Error(...)`) | `Object.assign(state, { ready: true })` | `assign({ ready: () => true })` |
| `rubico/no-imperative-control-flow` | Disallow `if`, `for`, `while`, `throw`, `async`, and `await` | `if (ok) return x;` | `switchCase` / `tap.if` / returned promises |
| `rubico/no-block-arrow` | Disallow block-bodied arrow functions (`=> { ... }`) | `(x) => { const y = f(x); return g(y); }` | `pipe([f, g])` |
| `rubico/no-passthrough-wrapper` | Disallow `() => fn()`, `(x) => x`, and `(x) => fn(x)` while preserving `this`-bound method wrappers like `(x) => list.push(x)` | `(text) => JSON.parse(text)` | `JSON.parse` |
| `rubico/no-destructure-pipe-wrapper` | Disallow `({ x }) => pipe(x, [...])` wrappers | `({ res }) => pipe(res, [send])` | `pipe([get("res"), send])` |

## License

MIT
