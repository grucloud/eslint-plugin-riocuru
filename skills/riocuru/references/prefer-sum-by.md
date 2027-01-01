# Add selected numeric values (`riocuru/prefer-sum-by`)

**Bad**

```js
pipe(orders, pluck("cents"), sum);
```

**Good**

```js
pipe(orders, sumBy(get("cents")));
```

## Scope

Matches adjacent `map(selector), sum` or `pluck(path), sum` stages. Use it for numeric results on arrays. A mapped Set can collapse duplicate results and a typed array can coerce them. Known async mappers are skipped because `sumBy` waits for each result.

The recommended configuration reports a warning. No autofix is provided.
