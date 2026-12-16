# Configure a fixed prefix or suffix (`rubico/no-template-prepend-append`)

Use `prepend` or `append` when a string has one changing part and one fixed part.

## Formal patterns

**Bad**

```js
(x) => `A${x}`;
```

**Good**

```js
prepend("A");
```

## Why this rule exists

A template arrow binds an argument only to insert it into the string. A configured stage states which end changes and can be reused across filenames or paths. Use a formatter for multiple substitutions or deliberate type conversion.

## Real-world examples

**Bad**

```js
(x) => `/users/${x}`;
```

**Good**

```js
prepend("/users/");
```

**Bad**

```js
(name) => `${name}.csv`;
```

**Good**

```js
append(".csv");
```
