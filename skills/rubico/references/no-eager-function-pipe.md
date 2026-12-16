# No function as eager pipe input (`rubico/no-eager-function-pipe`)

Never pass a function (arrow, function expression, or variable/declaration holding a function) as the eager first argument of `pipe(f, [g])`.

A configured combinator is also a function. Given `const render = map(renderCard)`, use `pipe(products, [render, display])`. Passing `render` as the eager input would leave the pipeline unexecuted.

## Formal patterns

In Rubico, `pipe` is polymorphic on its first argument:
- When the first argument is **non-function data** `a`, `pipe(a, [f, g])` **executes** immediately (`g(f(a))`).
- When the first argument is a **function** `f`, `pipe(f, [g])` **composes** instead of running — silently returning a new function without calling `f` or `g`.

| Intent | Bad | Good |
| --- | --- | --- |
| Call `f()`, pass result to `g` (`g(f())`) | `pipe(f, [g])` | `pipe([f, g])()` |
| Pass the function `f` itself to `g` (`g(f)`) | `pipe(f, [g])` | `g(f)` |

---

## Why this rule exists

### 1. Decide whether to call the function or pass it along

`pipe(f, [g])` returns a function immediately. Neither stage runs at that point. In Rubico 2.24.0, calling the returned function can also fail because the stage array is treated as a callable.

If `f` produces the input, put it first in the stage list. Use `pipe([f, g])` to define the pipeline and `pipe([f, g])()` to run it immediately.

If `f` is itself the input, pass it to the consumer. For a single wrapper, `g(f)` is the shortest form. For multiple wrappers, define the pipeline once and call it with `f`.

### 2. Inspect the right value

To inspect the **result** of the producer, set a breakpoint on the log line after `f`. The tap receives the resolved value and passes it to `g`.

```js
pipe([
  f,
  tap((value) => console.log("After f", value)),
  g,
])();
```

To inspect the **function itself**, place the tap before the first wrapper. The debugger can inspect the handler without invoking it.

```js
const buildServer = pipe([
  tap((handler) => console.log("Handler", handler.name)),
  withCors,
  createHttpServer,
]);
buildServer(handleRequest);
```

---

## Real-world examples

### 1. Zero-argument server / test setup

```js
// Bad: the server never starts
pipe(createAcmeServer, [
  testOrder,
  closeServer,
]);

// Good: invokes the pipeline immediately, easy to tap between stages
pipe([
  createAcmeServer,
  tap((server) => console.log("listening on", server.port)),
  testOrder,
  closeServer,
])();
```

### 2. Lazy token / nonce fetcher at start of a request

```js
// Bad: getFreshNonce is a function — pipe composes instead of fetching
const sendSigned = (payload) =>
  pipe(getFreshNonce, [
    (nonce) => signJws({ payload, nonce }),
    postToAcme,
  ]);

// Good: getFreshNonce() runs first and passes the nonce string downstream
const sendSigned = (payload) =>
  pipe([
    getFreshNonce,
    tap((nonce) => console.log("Nonce length", nonce.length)),
    (nonce) => signJws({ payload, nonce }),
    postToAcme,
  ])();
```

### 3. Passing a handler function into a server builder

When you genuinely want to transform/pass a *function* value `handleRequest` through stages (never calling `handleRequest()` upfront):

```js
// Bad: withCors never receives the handler
pipe(handleRequest, [withCors, createHttpServer]);

// Good: name the pipeline clearly, then call it with handleRequest
const serverOf = pipe([withCors, createHttpServer]);
const server = serverOf(handleRequest);
```

### 4. Single-stage function wrapper (`withBody(handler)`)

```js
// Bad
pipe(handleUpdate, [withBody]);

// Good: call directly — smaller and clearer
withBody(handleUpdate);
```
