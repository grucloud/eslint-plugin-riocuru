# Add numeric values (`riocuru/prefer-sum`)

Use `sum` as a pipeline stage to add the values of a numeric collection. The result for an empty collection is zero.

**Bad**

```js
pipe(widths, reduce((total, width) => total + width, 0));
```

**Good**

```js
pipe(widths, sum);
```

## Scope

The rule recognizes a Riocuru reducer or a native array reduction with exactly two arguments. The first must be a synchronous arrow adding its two parameters in order. The second must be the numeric literal `0`.

Keep a reducer for other initial values, property access, conversions, or a different computation. The rule cannot infer whether the inputs are numeric. Recommended severity is error. No autofix is provided.
