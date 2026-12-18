# Data through pipe, compose for wrappers (`riocuru/no-compose-data`)

`compose` runs its functions from right to left: `compose(f, g)(x)` is `f(g(x))`. Use it to stack wrappers, functions that take a handler and return a handler. Pass data and data stages through `pipe`, which lists the functions in the order they run.

## Formal patterns

| Bad | Good |
| --- | --- |
| `compose(x, f, g)` | `pipe(x, g, f)` |
| `compose(x, [f, g])` | `pipe(x, g, f)` |
| `compose(f, g, x)` | `pipe(x, g, f)` |
| `compose(map(f), filter(p))` | `pipe(filter(p), map(f))` |

Allowed: `compose(admin, withBody)`, `compose([withLogging, withAuth])`, `compose(...wrappers)`.

## Why this rule exists

The plugin's rules check the stages of `pipe`, and a pipeline reads in the order it runs. `compose` lists data stages backwards: in `compose(map(f), filter(p))` the filter runs first.

With wrappers, the order of `compose` is the order of the layers: in `compose(admin, withBody)(handler)` a request goes through `admin`, then `withBody`, then `handler`. A named stack states the layers once:

```js
const adminJson = compose(admin, withBody);

POST: adminJson(places.createPlace),
```

`compose` also takes data first and runs at once, like `pipe`: only `pipe` should take data. Data placed last is a bug: `compose(f, g, 3)` takes `3` for a function and returns a function instead of running.

## Active users' emails

**Bad**

```js
const activeEmails = compose(pluck("email"), filter(get("active")));
```

**Good**

```js
const activeEmails = pipe(filter(get("active")), pluck("email"));
```

## The error messages, one per line

**Bad**

```js
const errorText = compose(callProp("join", "\n"), pluck("message"));
```

**Good**

```js
const errorText = pipe(pluck("message"), callProp("join", "\n"));
```

## Limits

The rule sees data only when it is written as data: a literal, a template, an object, an array or a `new` expression. `compose(x, f)` with `x` a variable is left alone, as the rule cannot tell a value from a wrapper. A stage is a call of a Rubico combinator, such as `map(f)` or `get("a")`; a stage held in a variable, or an inline arrow, is left alone.
