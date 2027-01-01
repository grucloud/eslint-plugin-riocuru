# Rename keys (`riocuru/prefer-map-keys`)

Use `mapKeys` to change the keys of a plain object or a Map while retaining the original values.

**Bad**

```js
pipe(headers, map.entries(([name, value]) => [toLowerCase(name), value]));
```

**Good**

```js
pipe(headers, mapKeys(toLowerCase));
```

## Scope

The callback must destructure a key and value, call a named function with only the key, and return the unchanged value in the second slot. The rule skips default values, receiver methods, transformed values and functions shadowed by either parameter.

This is a warning. Check that the source is a plain object or Map, and that the transform accepts the extra value and source arguments. Riocuru awaits new keys. When several entries produce the same key the last entry wins. No autofix is provided.
