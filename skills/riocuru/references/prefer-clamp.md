# Limit a number to an inclusive interval (`riocuru/prefer-clamp`)

**Bad**

```js
Math.min(100, Math.max(0, percent));
```

**Good**

```js
pipe(percent, clamp(0, 100));
```

## Scope

Recognizes a binary `Math.min` containing a binary `Math.max` and the reverse nesting. Check which operand is the value and confirm the bounds are ordered. Reordering expressions with side effects can change behavior.

The recommended configuration reports a warning. No autofix is provided.
