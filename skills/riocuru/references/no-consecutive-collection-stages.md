# Combine compatible collection stages (`riocuru/no-consecutive-collection-stages`)

Combine adjacent operations only when the callbacks are pure, unary and independent of traversal order.

## Formal patterns

**Bad**

```js
pipe(map(A), map(B));
```

**Good**

```js
map(pipe(A, B));
```

## Why this rule exists

### 1. Avoid unnecessary intermediate collections

Two maps build a whole intermediate array. One map with a small pipeline describes the work for each item. Combining stages can change callback order and short-circuit work. Keep `map` followed by `filter` separate when the result must contain transformed items.

### 2. Preserve callback arguments and effects

Keep `pipe(map(Number), map((value, index) => value + index))` as two stages. For `[10, 20]` it produces `[10, 21]`. Inside a single mapper, only the first stage receives the index. The second would receive `undefined` for the index and produce `NaN`.

Combining `map(save)` with `some(isOk)` can skip writes after the first success. Check the implementation of named callbacks before combining stages. ESLint cannot prove that an arbitrary function is pure.

The rule combines callbacks it can trust: names, `get`, `eq`, `lt`, `lte`, `gt` and `gte`, `callProp` of a string method such as `startsWith` or `trim`, and arrows that only read values, compute, and call string methods or `test` on a regex literal without the `g` or `y` flag. It skips arrows that call other functions, methods that write such as `push`, and a global regex, whose `test` moves its `lastIndex`.

### 3. `map` followed by `flatMap`

The callback of `map` must only build a value from the item: read fields, and make an object, a list or a text of them. It then runs just before the callback of `flatMap`, which can do anything.

`map` keeps the index, so the callback of `flatMap` can use it. Keep the arrow, and start from the item:

```js
// Bad
pipe(
  Object.entries,
  map(([key, value]) => ({ key, value })),
  flatMap((entry, i) => fields({ path: `entry.${i + 1}` })(entry)),
);

// Good
pipe(
  Object.entries,
  flatMap((entry, i) =>
    pipe(
      entry,
      ([key, value]) => ({ key, value }),
      fields({ path: `entry.${i + 1}` }),
    ),
  ),
);
```

The rule skips a callback of `flatMap` that takes the collection as its third argument: without `map`, it is another collection. It also skips imported functions and configured calls such as `flatMap(createReader(options))`, which may use it.

### 4. Inspect one row or the entire batch

Inspect one parsed row at a time inside the mapper. To inspect the entire parsed batch, keep two maps and put the tap between them.

```js
map(
  pipe(
    parseRow,
    tap((row) => console.log("Parsed row", row.id)),
    normalizeRow,
  )
);
```

## Real-world examples

**Bad**

```js
pipe(map(parseRow), map(normalizeRow));
```

**Good**

```js
map(pipe(parseRow, normalizeRow));
```

**Bad**

```js
pipe(map(get("orders")), flatMap(get("lines")));
```

**Good**

```js
flatMap(get("orders.lines"));
```

**Bad**

```js
pipe(filter(isPaid), filter(isLate));
```

**Good**

```js
filter(and(isPaid, isLate));
```

**Bad**

```js
pipe(map(balanceOf), some(isNegative));
```

**Good**

```js
some(pipe(balanceOf, isNegative));
```

**Bad**

```js
pipe(
  params,
  keys,
  filter(callProp("startsWith", prefix + ".")),
  filter(callProp("endsWith", suffix)),
  filter((key) => /^\d+$/.test(key.slice(prefix.length + 1, key.length - suffix.length))),
);
```

**Good**

```js
pipe(
  params,
  keys,
  filter(
    and(
      callProp("startsWith", prefix + "."),
      callProp("endsWith", suffix),
      (key) => /^\d+$/.test(key.slice(prefix.length + 1, key.length - suffix.length)),
    ),
  ),
);
```

`and` stops at the first false check, so the key is tested only once its prefix and suffix match, as with the three filters.
