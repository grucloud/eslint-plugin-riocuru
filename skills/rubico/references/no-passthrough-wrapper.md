# Pass the function directly (`rubico/no-passthrough-wrapper`)

Use the existing function as a stage when an arrow only forwards its argument. Use `identity` when it only returns its input.

## Formal patterns

**Bad**

```js
(x) => A(x);
```

**Good**

```js
A;
```

## Why this rule exists

An extra arrow gives the reader another call to check and the debugger another frame to step through. Keep a wrapper when it binds a receiver, discards arguments or adapts a callback signature.

### Preserve argument adapters

Array mappers receive the item, index and array. With `["10", "11", "12"]`, `map(parseInt)` produces `[10, NaN, 1]` because `parseInt` treats the index as its radix. Keep `map((text) => parseInt(text))` to pass only the text. This gives `[10, 11, 12]`.

## Real-world examples

**Bad**

```js
(x) => formatPrice(x);
```

**Good**

```js
formatPrice;
```

**Bad**

```js
(row) => row;
```

**Good**

```js
identity;
```
