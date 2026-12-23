# Pass the input to `switchCase` (`riocuru/no-switchcase-thunks`)

`switchCase` passes its input to each predicate and branch. Give it functions of the input, instead of `() => ...` functions that close over a parameter and a final `()`.

## Formal patterns

| Input | Bad | Good |
|---|---|---|
| The whole value | `(x) => switchCase(() => p(x), () => f(x), () => g(x))()` | `switchCase(p, f, g)` |
| One field | `({ x }) => switchCase(() => p(x), () => f(x), () => g(x))()` | `pipe(get("x"), switchCase(p, f, g))` |
| Several fields | `({ x, y }) => switchCase(() => p(x), () => f(y), () => g(x))()` | `switchCase(pipe(get("x"), p), pipe(get("y"), f), pipe(get("x"), g))` |

## Why this rule exists

The `() =>` wrappers and the final `()` are only there because the input stays outside `switchCase`. Forgetting the final `()` returns a function, which is truthy, instead of the result. Without them, the `switchCase` is a stage that any pipeline can use.

## Keep a value from an outer scope

A case that does not read the input keeps its `() => ...`.

**Bad**

```js
tap((res) =>
  switchCase(
    () => expectedStatus,
    () => assert.equal(res.status, expectedStatus),
    () => res,
  )(),
);
```

**Good**

```js
tap(
  switchCase(
    () => expectedStatus,
    (res) => assert.equal(res.status, expectedStatus),
    identity,
  ),
);
```

## Check the arguments

`switchCase` passes every argument it receives. With `map(switchCase(p, f, g))`, `f` also receives the index. Keep `(x) => f(x)` when `f` reads a second argument, or start with `pipe(get("x"), ...)`, which passes one value.

## Limits

- Only non-`async` arrows with one parameter, a name or an object pattern, are reported.
- Every argument of `switchCase` must be a `() => ...` function or a literal. Other arguments, such as `f(x)`, are left alone.
- At least one case must read the parameter.
