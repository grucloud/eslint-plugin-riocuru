# Pipe into a configured function (`riocuru/no-nested-curried-call`)

A curried function `f(a)` is configured first, then called with the data. When that data is the result of another call, `f(a)(g(x))` runs `g` first but reads it last. Pipe the value through `g`, then through `f(a)`.

## Formal patterns

| Bad | Good |
| --- | --- |
| `f(a)(g(x))` | `pipe(x, g, f(a))` |
| `f(a)(g())` | `pipe(g, f(a))()` |

## Why this rule exists

`f(a)(g(x))` is read inside out: the call that runs first is in the middle. A pipe lists the steps in the order they run. It also leaves room for a `tap` between them, where a breakpoint can inspect the value `f(a)` gets.

## Send an error

**Bad**

```js
respond(res, 500)(errorXml(error));
```

**Good**

```js
pipe(error, errorXml, respond(res, 500));
```

The stages read in the order they run: the error, its XML, the response.

## Build operations from a spec

**Bad**

```js
const container = opsFromSpec({ axios })(containersSpec());
```

**Good**

```js
const container = pipe(containersSpec, opsFromSpec({ axios }))();
```

## Scope

The rule reports a call whose callee is a call of a name, `f(a)`, and whose single argument is a call of a name with at most one argument, `g(x)` or `g()`. It skips:

- other arguments: a value, `f(a)(x)`, or several, `f(a)(g(x), y)`;
- inner calls with several or spread arguments, `g(x, y)`, and method calls, `obj.g(x)`, which need their receiver;
- Rubico combinators called with data, `switchCase([...])(x)`: see [`riocuru/no-data-last-combinator`](no-data-last-combinator.md).

There is no automatic fix.
