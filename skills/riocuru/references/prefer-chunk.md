# Split a sequence into fixed-size batches (`riocuru/prefer-chunk`)

**Bad**

```js
Array.from({ length: Math.ceil(ids.length / 2) }, (_, i) => ids.slice(i * 2, (i + 1) * 2));
```

**Good**

```js
pipe(ids, chunk(2));
```

## Scope

Matches `Array.from` with a length computed by `Math.ceil` and a slice from `i * width` to `(i + 1) * width`. The source and width must agree throughout. Confirm that the width is a positive safe integer.

The recommended configuration reports an error. No autofix is provided.
