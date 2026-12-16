# Use a named type predicate (`rubico/no-typeof`)

Use an existing predicate such as `isString` or `isFunction` when its accepted values match the intended contract.

## Formal patterns

**Bad**

```js
(x) => typeof x === "string";
```

**Good**

```js
isString;
```

## Why this rule exists

A named predicate removes the parameter, comparison and repeated type string from each callback. Verify the accepted domain first. Rubico `isString` also accepts boxed strings, while the primitive `typeof` check excludes them.

## Real-world examples

**Bad**

```js
(value) => typeof value === "string";
```

**Good**

```js
isString;
```

**Bad**

```js
(handler) => typeof handler === "function";
```

**Good**

```js
isFunction;
```

**Bad**

```js
(row) => typeof row.label === "string";
```

**Good**

```js
pipe([get("label"), isString]);
```
