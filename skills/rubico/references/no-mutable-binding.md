# Carry results through the pipeline (`rubico/no-mutable-binding`)

Use `const` for a stable binding. When a value changes through successive operations, compose those operations.

## Formal patterns

**Bad**

```js
let A = f(x);
```

**Good**

```js
const A = f(x);
```

## Why this rule exists

Reusing `total` for the subtotal and final amount forces the reader to track its meaning line by line. `pipe(cart, [subtotal, addTax])` makes the order explicit without naming either intermediate result. Declaring an object with `const` still allows its properties to change.

## Real-world examples

**Bad**

```js
let limit = 100;
```

**Good**

```js
const limit = 100;
```

**Bad**

```js
var retries = 3;
```

**Good**

```js
const retries = 3;
```

**Bad**

```js
let total = subtotal(cart);
total = addTax(total);
```

**Good**

```js
const total = pipe(cart, [subtotal, addTax]);
```
