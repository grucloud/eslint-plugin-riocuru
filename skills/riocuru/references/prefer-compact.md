# Remove falsy values (`riocuru/prefer-compact`)

**Bad**

```js
pipe(labels, filter(Boolean));
```

**Good**

```js
pipe(labels, compact);
```

## Scope

Recognizes `filter(Boolean)` and native `.filter(Boolean)` with the global `Boolean`. A preceding map takes priority through `prefer-filter-map`. A count or emptiness check can consume the predicate directly.

The recommended configuration reports an error. No autofix is provided.
