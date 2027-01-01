# Generate consecutive integer indices (`riocuru/prefer-range`)

**Bad**

```js
Array.from({ length: pageCount }, (_, index) => index);
```

**Good**

```js
pipe(pageCount, range(0));
```

## Scope

Matches `Array.from` with a single length property and a synchronous arrow returning its second parameter. Use `range` when the length is a safe integer. Native `Array.from` also coerces strings and fractions. `range` needs Riocuru 0.28.0.

Recommended severity is error. No autofix is provided.
