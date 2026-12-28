# Express control flow with stages (`riocuru/no-imperative-control-flow`)

Use `switchCase` for branches, `tryCatch` for error recovery, collection operations for iteration, and `pipe` to sequence asynchronous steps.

## Formal patterns

### Branch with `switchCase`

**Bad**

```js
function route(x) {
  if (test(x)) return f(x);
  return g(x);
}
```

**Good**

```js
const route = switchCase(test, f, g);
```

### Handle errors with `tryCatch`

**Bad**

```js
function run(x) {
  try {
    return f(x);
  } catch (error) {
    return recover(error, x);
  }
}
```

**Good**

```js
const run = tryCatch(f, recover);
```

The recovery function receives the error followed by the original input. It handles both synchronous throws and rejected promises.

Pass the cleanup of a `finally` block as the third argument, and `undefined` when there is nothing to recover.

**Bad**

```js
const run = (x) => {
  try {
    return f(x);
  } finally {
    clean(x);
  }
};
```

**Good**

```js
const run = tryCatch(f, undefined, clean);
```

The cleanup receives the original input.

### Run an effect for each item with `forEach`

**Bad**

```js
for (const x of items) f(x);
```

**Good**

```js
pipe(items, forEach(f));
```

### Sequence asynchronous steps with `pipe`

**Bad**

```js
async (x) => B(await A(x));
```

**Good**

```js
pipe(A, B);
```

When `A` returns a promise, `pipe` waits for it to resolve before passing the result to `B`. If both stages are synchronous, the pipeline returns a plain value. Check whether the caller requires a promise.

### Fail with a function which only throws

Prefer `reject` in a pipeline which may be asynchronous. An API which must throw at once, such as a synchronous one, cannot use it: `reject` returns a promise. A `throw` is allowed when it is the only statement of a function. The function names the failure, and `switchCase` or `tap.if` choose when it runs.

**Bad**

```js
const checkAge = (user) => {
  if (user.age < 0) throw new RangeError(`Wrong age: ${user.age}`);
  return user;
};
```

**Good**

```js
const refuseAge = ({ age }) => {
  throw new RangeError(`Wrong age: ${age}`);
};

const checkAge = tap.if(pipe(get("age"), gt(0)), refuseAge);
```

A `throw` after another statement, in an `if`, or outside a function is still reported.

### Produce a sequence with a generator

A `while`, `do..while`, `for` or `for..of` loop that contains a `yield` is allowed. It computes each value only when the caller asks for it, which `map` and `reduce` cannot do. Keep the generator small and process its values in a pipeline.

```js
function* iterate({ state, next }) {
  while (state) {
    yield state;
    state = next(state);
  }
}

const findRoot = pipe(
  (node) => ({ state: node, next: get("parent") }),
  iterate,
  find(isRoot),
);
```

`find` stops the generator at the first match. Any other loop is still reported, and so are `if`, `try` and `await` inside a generator.

## Why this rule exists

### 1. Give each function one job

A function that loads, branches and handles errors forces readers to track several paths at once. Named stages let you test the loader, each branch and recovery independently. Use `map.series` for ordered asynchronous work.

### 2. Trace a single branch

Place a tap only in the cache-hit branch. If the breakpoint never fires, check the predicate before investigating the cache reader.

```js
switchCase(
  isCached,
  pipe(
    tap((req) => console.log("Cache hit", req.method)),
    readCache,
  ),
  fetchPage,
);
```

## Real-world examples

### Choose between the cache and the network

**Bad**

```js
function route(req) {
  if (isCached(req)) return readCache(req);
  return fetchPage(req);
}
```

**Good**

```js
const route = switchCase(isCached, readCache, fetchPage);
```

### Recover from a parsing error

**Bad**

```js
function readSettings(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    return defaults;
  }
}
```

**Good**

```js
const readSettings = tryCatch(JSON.parse, () => defaults);
```

Keep validation outside this recovery step so a validation error still reaches the caller.

### Save each row synchronously

**Bad**

```js
for (const row of rows) saveSync(row);
```

**Good**

```js
pipe(rows, forEach(saveSync));
```

### Load a user before rendering

**Bad**

```js
async (id) => renderUser(await loadUser(id));
```

**Good**

```js
pipe(loadUser, renderUser);
```
