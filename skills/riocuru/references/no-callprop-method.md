# Prefer string and sequence helpers (`riocuru/no-callprop-method`)

Use riocuru's built-in string and sequence shortcuts instead of `callProp("split", ...)`, `callProp("join", ...)`, `callProp("trim")`, etc.

## Formal patterns

**Bad**

```js
pipe(arn, callProp("trim"), callProp("split", ":"), callProp("at", -2));
```

**Good**

```js
pipe(arn, trim, split(":"), at(-2));
```

## Covered helpers

- **Unary stages (pass without calling):** `trim`, `toLowerCase`, `toUpperCase`
- **Curried stages:** `at`, `endsWith`, `join`, `match`, `replace`, `replaceAll`, `slice`, `split`, `startsWith`

## Scope and semantics

`callProp("at", 0)` and `callProp("at", -1)` are deferred to [`riocuru/prefer-first-last`](prefer-first-last.md), which recommends `first` and `last`. Calls with spread arguments or more arguments than the helper accepts are skipped.
