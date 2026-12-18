# Use collection combinators directly (`riocuru/no-callprop-collection`)

Choose the Rubico operation that describes what happens to the collection, such as `map` or `filter`.

## Formal patterns

**Bad**

```js
callProp("map", f);
```

**Good**

```js
map(f);
```

## Why this rule exists

Native array `map` returns an array of promises when the callback is asynchronous. Rubico `map` resolves the results before the next stage runs. Calling `map(loadProfile)` directly also removes the method name string and the dispatch through `callProp`.

## Real-world examples

**Bad**

```js
callProp("map", loadProfile);
```

**Good**

```js
map(loadProfile);
```

**Bad**

```js
callProp("filter", isPublished);
```

**Good**

```js
filter(isPublished);
```

**Bad**

```js
callProp("some", isOverdue);
```

**Good**

```js
some(isOverdue);
```

## Limits

The Rubico combinator and the native method differ for some callbacks, and the rule reports only where they agree:

- `map`, `filter`, `forEach` and `reduce` pass the same arguments as the native methods: always reported;
- `some` and `every` pass the item only, where the native methods also pass the index and the array: reported when the callback reads one argument;
- `flatMap` splits a string result into characters, where the native method keeps it whole: reported when the callback is an arrow returning an array literal, such as ``(path) => [path, `${path}/callback`]``.

Without an initial value, Rubico `reduce` returns `undefined` for an empty array, where the native method throws.
