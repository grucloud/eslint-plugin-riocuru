# Run an effect for each item (`riocuru/no-map-tap`)

Use `forEach` when each callback performs an effect and the original array should continue downstream.

## Formal patterns

**Bad**

```js
map(tap(A));
```

**Good**

```js
forEach(A);
```

## Why this rule exists

A mapped tap returns each item just so `map` can collect it again. `forEach(recordMetric)` removes the nested callback and preserves the input array. Check ordering requirements before using concurrent asynchronous effects.

## Real-world example

**Bad**

```js
map(tap(recordMetric));
```

**Good**

```js
forEach(recordMetric);
```
