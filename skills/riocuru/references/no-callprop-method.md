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
- **Curried stages:** `at`, `endsWith`, `includes`, `indexOf`, `join`, `match`, `matchAll`, `replace`, `replaceAll`, `slice`, `sort`, `split`, `startsWith`

## Looking for an item

Use `includes(item)` for a substring or an item of an array. Unlike `callProp`, it does not throw when the value is missing. Calls with a start position, with spreads or without an item stay on `callProp`.

**Bad**

```js
pipe(host, callProp("includes", ":"));
```

**Good**

```js
pipe(host, includes(":"));
```

## Finding a position

Use `indexOf(item)` for the first match or `indexOf(item, fromIndex)` to start at a specific position. The helper returns `-1` when there is no match. Calls without a search item, with spreads or with extra arguments stay on `callProp`.

**Bad**

```js
pipe(filePath, callProp("indexOf", "/", 4));
```

**Good**

```js
pipe(filePath, indexOf("/", 4));
```

## Listing every match

`matchAll(pattern)`, since riocuru 0.26.0, returns an array, so the conversion goes away.

**Bad**

```js
pipe(route, callProp("matchAll", /\{(\w+)\}/g), Array.from, map(get(1)));
```

**Good**

```js
pipe(route, matchAll(/\{(\w+)\}/g), map(get(1)));
```

The rule only reports `callProp("matchAll", ...)` when the next stage is `Array.from` or `(matches) => [...matches]`. Before `reduce`, it finds one match at a time, which saves memory on a large text.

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
Keep `callProp("sort", ...)` when the input must change in place. The rule gives
advice without an automatic fix.

The rule also reports `callProp("toSorted", compare)`, which does exactly the same as `sort(compare)`.

## Scope and semantics

`callProp("at", 0)` and `callProp("at", -1)` are deferred to [`riocuru/prefer-first-last`](prefer-first-last.md), which recommends `first` and `last`. Calls with spread arguments or more arguments than the helper accepts are skipped.
