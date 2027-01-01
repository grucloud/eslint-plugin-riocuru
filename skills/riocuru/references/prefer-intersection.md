# Keep values present in another collection (`riocuru/prefer-intersection`)

**Bad**

```js
pipe(tags, filter(isIn(allowed)));
```

**Good**

```js
pipe(tags, intersection(allowed));
```

## Scope

Matches `filter(isIn(items))`. The result keeps matching duplicates. A size check takes priority when only a count is needed.

The recommended configuration reports an error. No autofix is provided.
