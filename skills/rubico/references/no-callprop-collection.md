# Use collection combinators directly (`rubico/no-callprop-collection`)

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
