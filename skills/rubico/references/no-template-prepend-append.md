# Configure a fixed prefix or suffix (`riocuru/no-template-prepend-append`)

Use `prepend` or `append` when the value a stage gets is at one end of a string and the rest is the same for every value.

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

A template arrow binds an argument only to insert it into the string. A configured stage states which end changes and can be reused across filenames or paths.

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

The rest of the string can hold values the arrow captures: they are the same for every value the stage gets.

**Bad**

```js
(network) => `${network}/${prefix}`;
```

**Good**

```js
append(`/${prefix}`);
```

## When to keep the template

- The parameter is in the middle, `` (x) => `a${x}b` ``, or used twice, `` (x) => `${x}/${x}` ``.
- The value is not always a string or an array. A template converts any value, `` `${undefined}.js` `` is `"undefined.js"`, while `append(".js")` throws on `undefined`. Check the type first, `switchCase([isString, append(".js"), () => undefined])`.
