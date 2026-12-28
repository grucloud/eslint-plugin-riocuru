# Write transformations in execution order (`riocuru/no-nested-call-arrow`)

Replace a nested unary call with a pipeline of the same functions.

## Formal patterns

**Bad**

```js
(x) => B(A(x));
```

**Good**

```js
pipe(A, B);
```

## Why this rule exists

To follow `B(A(x))`, the reader starts in the middle and works outward. `pipe(A, B)` lists each operation once in execution order. If `A` returns a promise, the pipeline waits before passing its result to `B`.

## Real-world examples

**Bad**

```js
(x) => validateConfig(parseJSON(x));
```

**Good**

```js
pipe(parseJSON, validateConfig);
```

**Bad**

```js
(x) => calculateTotal(loadCart(x));
```

**Good**

```js
pipe(loadCart, calculateTotal);
```

## Allowed: a function defined further down

`pipe(A, B)` reads both functions when the pipeline is built. When one of them is a `const`, `let` or `var` which gets its value later, as in a recursion, `pipe` fails with a `ReferenceError`. The arrow waits for the call, and stays:

```js
const resolveSource = (context) => resolve(toSource(context));

const resolve = switchCase(hasSource, resolveSource, readKeys);
```

Inside a function, the names are read when the function runs, so the rule still reports the arrow there.
