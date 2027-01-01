# Check that no item matches (`riocuru/prefer-none`)

**Bad**

```js
pipe(jobs, not(some(get("failed"))));
```

**Good**

```js
pipe(jobs, none(get("failed")));
```

## Scope

Matches `not(some(test))` with one predicate. The short circuit and asynchronous behavior are preserved.

The recommended configuration reports a warning. No autofix is provided.
