# Make a dynamic lookup a stage (`rubico/no-dynamic-bracket-lookup`)

Use `get([key])` for a variable property name. Keep the key in scope when it varies per call.

## Formal patterns

**Bad**

```js
(x) => x[A];
```

**Good**

```js
get([A]);
```

## Why this rule exists

A configured getter removes the arrow that repeats the record argument. The single-element path also treats a key such as `"price.usd"` as one property. When the key changes and the table stays fixed, use `code => pipe(labels, [get([code])])`.

## Real-world examples

**Bad**

```js
(x) => x[column];
```

**Good**

```js
get([column]);
```

**Bad**

```js
(code) => labels[code];
```

**Good**

```js
(code) => pipe(labels, [get([code])]);
```
