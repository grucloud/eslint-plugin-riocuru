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
- **Curried stages:** `at`, `endsWith`, `join`, `match`, `replace`, `replaceAll`, `slice`, `sort`, `split`, `startsWith`

## Sorting a copy

**Bad**

```js
pipe(prices, callProp("sort", comparePrices));
```

**Good**

```js
pipe(prices, sort(comparePrices));
```

Use `sort()` for the native default order. Both forms return a sorted copy.
Keep the original call when the input must change in place. The rule gives
advice without an automatic fix.

## Scope and semantics

`callProp("at", 0)` and `callProp("at", -1)` are deferred to [`riocuru/prefer-first-last`](prefer-first-last.md), which recommends `first` and `last`. Calls with spread arguments or more arguments than the helper accepts are skipped.
