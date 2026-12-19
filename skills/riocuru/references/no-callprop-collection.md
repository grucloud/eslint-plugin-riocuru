# Use collection combinators directly (`riocuru/no-callprop-collection`)

Choose the riocuru operation that describes what happens to the collection, such as `map` or `filter`.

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

Native array `map` returns an array of promises when the callback is asynchronous. riocuru `map` resolves the results before the next stage runs. Calling `map(loadProfile)` directly also removes the method name string and the dispatch through `callProp`.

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

`map`, `filter`, `forEach`, `reduce`, `some`, `every` and `flatMap` pass the same arguments as the native methods, the item, the index and the array. `flatMap` flattens one level, like the native method: a string result stays whole.

Without an initial value, riocuru `reduce` returns `undefined` for an empty array, where the native method throws.
