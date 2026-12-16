# Replace a block with a single expression (`rubico/no-block-arrow`)

When a block only names successive results and returns the last one, compose the operations with `pipe`.

## Formal patterns

**Bad**

```js
(x) => {
  const y = A(x);
  return B(y);
};
```

**Good**

```js
pipe([A, B]);
```

## Why this rule exists

The block requires the reader to follow a parameter, a local variable and a return statement to discover two operations. `pipe([A, B])` lists those operations in execution order. Keep a factory block when it prepares shared resources once and immediately returns an object of methods.

## Real-world example

**Bad**

```js
(x) => {
  const y = parseInvoice(x);
  return totalLines(y);
};
```

**Good**

```js
pipe([parseInvoice, totalLines]);
```
