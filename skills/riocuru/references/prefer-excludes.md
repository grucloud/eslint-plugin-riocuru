# Test whether a value is absent (`riocuru/prefer-excludes`)

**Bad**

```js
pipe(path, not(includes("..")));
```

**Good**

```js
pipe(path, excludes(".."));
```

## Scope

Matches `not(includes(item))`. A method on an arbitrary receiver or a call with a starting position is left alone.

The recommended configuration reports a warning. No autofix is provided.
