# Combine compatible collection stages (`rubico/no-consecutive-collection-stages`)

Combine adjacent operations only when the callbacks are pure, unary and independent of traversal order.

## Formal patterns

**Bad**

```js
pipe([map(A), map(B)]);
```

**Good**

```js
map(pipe([A, B]));
```

## Why this rule exists

### 1. Avoid unnecessary intermediate collections

Two maps build a whole intermediate array. One map with a small pipeline describes the work for each item. Combining stages can change callback order and short-circuit work. Keep `map` followed by `filter` separate when the result must contain transformed items.

### 2. Preserve callback arguments and effects

Keep `pipe([map(Number), map((value, index) => value + index)])` as two stages. For `[10, 20]` it produces `[10, 21]`. Inside a single mapper, only the first stage receives the index. The second would receive `undefined` for the index and produce `NaN`.

Combining `map(save)` with `some(isOk)` can skip writes after the first success. Check the implementation of named callbacks before combining stages. ESLint cannot prove that an arbitrary function is pure.

### 3. Inspect one row or the entire batch

Inspect one parsed row at a time inside the mapper. To inspect the entire parsed batch, keep two maps and put the tap between them.

```js
map(
  pipe([
    parseRow,
    tap((row) => console.log("Parsed row", row.id)),
    normalizeRow,
  ])
);
```

## Real-world examples

**Bad**

```js
pipe([map(parseRow), map(normalizeRow)]);
```

**Good**

```js
map(pipe([parseRow, normalizeRow]));
```

**Bad**

```js
pipe([filter(isPaid), filter(isLate)]);
```

**Good**

```js
filter(and([isPaid, isLate]));
```

**Bad**

```js
pipe([map(balanceOf), some(isNegative)]);
```

**Good**

```js
some(pipe([balanceOf, isNegative]));
```
