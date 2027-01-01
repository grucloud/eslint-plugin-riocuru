# Check for a nonempty collection (`riocuru/prefer-is-not-empty`)

**Bad**

```js
pipe(cart, not(isEmpty));
```

**Good**

```js
pipe(cart, isNotEmpty);
```

## Scope

Matches `not(isEmpty)` including Riocuru aliases. `filter(not(isEmpty))` is already covered by `no-filter-not`.

The recommended configuration reports a warning. No autofix is provided.
