# Expose each method as a stage (`riocuru/no-method-chain`)

Use a separate `callProp` stage for each transformation in a method chain.

[prefer-count](prefer-count.md) handles filtered array lengths. [prefer-lines](prefer-lines.md) handles LF and CRLF splitting so the same expression gets one recommendation.

## Formal patterns

**Bad**

```js
(x) => f(x).trim().toLowerCase();
```

**Good**

```js
pipe(f, callProp("trim"), callProp("toLowerCase"));
```

## Why this rule exists

A chain such as `normalize(path).split("/").join("-")` hides the segments inside one expression. Separate stages let you inspect the segments without splitting the function into temporary assignments. Mutating methods such as `sort` still mutate their receiver.

## Real-world examples

**Bad**

```js
(x) => readTitle(x).trim().toLowerCase();
```

**Good**

```js
pipe(readTitle, callProp("trim"), callProp("toLowerCase"));
```

**Bad**

```js
(path) => normalize(path).split("/").join("-");
```

**Good**

```js
pipe(normalize, callProp("split", "/"), callProp("join", "-"));
```

**Bad**

```js
(data) => Object.entries(data).find(hasValue);
```

**Good**

```js
pipe(Object.entries, find(hasValue));
```

## Collection methods

The rule reports `map`, `filter`, `flatMap`, `forEach`, `find`, `findIndex`, `findLast`, `findLastIndex`, `some`, `every`, `reduce` and `reduceRight` on the result of a call. It accepts `items.map(f)`, a query such as `collection("users").find({ name })`, and a `thisArg`, which riocuru does not have.

There is no automatic fix, because some results differ:

- riocuru waits for the promises that a callback returns. `f(x).map(load)` gives an array of promises, and `pipe(x, f, map(load))` gives a promise of an array.
- riocuru `forEach` returns its input, not `undefined`.
- The iterator of `map.values()` stays lazy with its own methods. riocuru reads all of it.

In code which runs for every value of a large input, the native method is faster. Keep it there, with an exemption which gives the reason.

The [prefer-pairwise](prefer-pairwise.md) rule handles `items.slice(1).map((item, i) => [items[i], item])` so that the chain receives a single recommendation.

For reverse searches, use `pipe(loadUsers(), findLast(active))` or `pipe(loadUsers(), findLastIndex(active))`. Calls with a separate `thisArg` are left alone.

More specific recommendations take precedence for [sums](prefer-sum.md), [truthy mapped results](prefer-filter-map.md) and [suffix slices](prefer-last-slice.md).
