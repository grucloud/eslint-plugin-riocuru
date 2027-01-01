# Count matching items (`riocuru/prefer-count`)

**Bad**

```js
pipe(orders, filter(get("paid")), size);
```

**Good**

```js
pipe(orders, count(get("paid")));
```

## Exactly one match

Compare the count in the next stage.

**Bad**

```js
pipe(hosts, filter(matchesPhone), eq(size, 1));
```

**Good**

```js
pipe(hosts, count(matchesPhone), eq(1));
```

Keep two operands with `gt`, `gte`, `lt` and `lte`: a single one is the left operand, so `gt(1)` means `1 > count`.

**Bad**

```js
pipe(hosts, filter(matchesPhone), gt(size, 1));
```

**Good**

```js
pipe(hosts, gt(count(matchesPhone), 1));
```

## Scope

Matches consecutive Riocuru `filter` and `size` stages, `size` compared in the stage after `filter`, and native array `items.filter(test).length`.

- A count compared with zero belongs to [prefer-is-empty](prefer-is-empty.md), which recommends `some`.
- `filter` runs an async predicate on all the items together, and `count` on one item after the other. A predicate declared `async` in the same file is left alone. The rule cannot see that an imported one is async: keep `filter` followed by `size` there, with an ESLint comment that says why.
- A comparison with a function, such as `eq(size, get("max"))`, is left alone: the function reads the filtered items.
- `filter` skips the holes of a sparse array, and `count` counts them as `undefined`.
- `count` needs Riocuru 0.28.0.

Recommended severity is error. No autofix is provided.
