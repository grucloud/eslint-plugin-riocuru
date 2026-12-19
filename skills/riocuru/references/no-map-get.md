# Project one field with pluck (`riocuru/no-map-get`)

Use `pluck` when every item contributes the same field path.

For collection counts, [`riocuru/prefer-size`](prefer-size.md) recommends `map(size)` for `map(get("length"))`. For a field named `size`, use `pluck("size")`.

## Formal patterns

**Bad**

```js
map(get("A"));
```

**Good**

```js
pluck("A");
```

## Why this rule exists

The path is the only configuration needed for this transformation. `pluck("sku")` removes a nested getter and tells the reader to expect a collection of SKU values. Keep `map` when each selected value also needs processing.

## Real-world examples

**Bad**

```js
map(get("sku"));
```

**Good**

```js
pluck("sku");
```

**Bad**

```js
map(get("customer.id"));
```

**Good**

```js
pluck("customer.id");
```
