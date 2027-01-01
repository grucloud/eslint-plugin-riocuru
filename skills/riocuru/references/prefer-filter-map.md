# Keep truthy mapped values (`riocuru/prefer-filter-map`)

Use `filterMap(fn)` when the next stage after mapping removes every falsy result. Riocuru can do this in one pass over an array with a synchronous mapper.

**Bad**

```js
pipe(names, map(trim), filter(Boolean));
```

**Good**

```js
pipe(names, filterMap(trim));
```

## Mapped strings

A string is empty exactly when it is falsy, so `filterMap` also replaces `filterOut(isEmpty)` after a mapper that returns a string.

**Bad**

```js
pipe(log, lines, map(trim), filterOut(isEmpty));
```

**Good**

```js
pipe(log, lines, filterMap(trim));
```

The rule recognizes `trim`, `toLowerCase`, `toUpperCase`, `String`, `join`, `replace`, `replaceAll`, `prepend` and `append` with a string, and a `pipe` that ends with one of them. Keep `filterOut(isEmpty)` after any other mapper: `filterMap` keeps `[]` and `{}`, and removes `0` and `false`.

## Native arrays

**Bad**

```js
lines.map(parseLine).filter(Boolean);
```

**Good**

```js
pipe(lines, filterMap(parseLine));
```

## Scope

The stages must be adjacent and `Boolean` must be the global function. The rule skips custom predicates, extra callback arguments and spread arguments.

Check whether `false`, `0` or an empty string should survive. Also check async mappers and sparse arrays. Riocuru awaits mapped promises before filtering and visits empty slots, whereas native array methods skip empty slots and treat promises as truthy.

Recommended severity is error. No autofix is provided.
