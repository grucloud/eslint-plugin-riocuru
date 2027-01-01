# Find the minimum or maximum of numeric values (`riocuru/prefer-min-max`)

**Bad**

```js
Math.min(...prices);
```

**Good**

```js
pipe(prices, min);
```

**Bad**

```js
Math.max(...widths);
```

**Good**

```js
pipe(widths, max);
```

## Scope

Matches a single spread argument to the global `Math.min` or `Math.max`. Calls with a fallback or several arguments are left alone. Use these helpers for numeric collections. `min` and `max` need Riocuru 0.28.0.

Recommended severity is error. No autofix is provided.
