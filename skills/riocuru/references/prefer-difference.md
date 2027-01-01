# Remove values present in another collection (`riocuru/prefer-difference`)

**Bad**

```js
pipe(tags, filterOut(isIn(hidden)));
```

**Good**

```js
pipe(tags, difference(hidden));
```

## Scope

Matches `filterOut(isIn(items))` with one argument in each call. `difference` keeps duplicate survivors.

The recommended configuration reports an error. No autofix is provided.
