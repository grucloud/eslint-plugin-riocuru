# Keep continuations inside the pipeline (`rubico/no-pipe-chain`)

Add the next operation to the stage list and use `tryCatch` around the work that can fail.

## Formal patterns

**Bad**

```js
pipe(A, [B]).then(C);
```

**Good**

```js
pipe(A, [B, C]);
```

## Why this rule exists

A synchronous result may have no `then` or `catch` method. A single stage list handles both forms and removes the extra promise chain. Limit recovery to the operation whose failure the handler understands.

## Real-world examples

**Bad**

```js
pipe(file, [readText]).then(parseCSV);
```

**Good**

```js
pipe(file, [readText, parseCSV]);
```

**Bad**

```js
pipe(raw, [parseJSON]).catch(useDefaults);
```

**Good**

```js
pipe(raw, [tryCatch(parseJSON, useDefaults)]);
```
