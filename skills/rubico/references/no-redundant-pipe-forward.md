# Return the composed pipeline directly (`rubico/no-redundant-pipe-forward`)

Use `pipe([A, B])` when the outer arrow only forwards its input into `pipe`.

## Formal patterns

**Bad**

```js
(x) => pipe(x, [A, B]);
```

**Good**

```js
pipe([A, B]);
```

## Why this rule exists

The forwarding arrow names the same input twice and builds the pipeline on every call. Defining the pipeline once gives callers a reusable function. Keep an outer scope when later stages capture the original input or when a wrapper deliberately restricts arguments.

## Real-world example

**Bad**

```js
(x) => pipe(x, [decodeMessage, dispatch]);
```

**Good**

```js
pipe([decodeMessage, dispatch]);
```
