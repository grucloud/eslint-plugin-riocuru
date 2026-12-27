# Do not call a function after a long inline object (`riocuru/no-inline-config-call`)

When a curried function gets an object written over several lines, the data comes last, after the closing brace. Build the object in its own stage, or start from the data.

## Formal patterns

| Bad | Good |
| --- | --- |
| `f({ … })("x")`, where `f({ … })` is a client or an action | `pipe({ … }, f, applyTo("x"))` |
| `f({ … })(x)`, where `f({ … })` transforms `x` | `pipe(x, f({ … }))` |

## Why this rule exists

The most important word of the call is the easiest to miss: it sits alone on the last line. In a pipeline, the steps are in the order they run, and a `tap` can show the object before the call.

## Call an operation of a client

**Bad**

```js
const listUsers = ({ region, host }) =>
  iam({
    ...config,
    region,
    fetch: mock({ host, xml: "<ListUsersResponse/>" }),
  })("ListUsers");
```

**Good**

```js
const mockListUsers = ({ host }) => mock({ host, xml: "<ListUsersResponse/>" });

const listUsers = pipe(
  all({ region: get("region"), fetch: mockListUsers }),
  (options) => ({ ...config, ...options }),
  iam,
  applyTo("ListUsers"),
);
```

## Transform a value

**Bad**

```js
flatMap((value) =>
  fields({
    shape,
    separator: ".member.",
  })(value),
);
```

**Good**

```js
flatMap(
  fields({
    shape,
    separator: ".member.",
  }),
);
```

When the options depend on the value, keep the arrow and start from the value: `(value, i) => pipe(value, fields({ … }))`.

## Scope

The rule reports `f({ … })(x)` when `f` is an identifier, its only argument is an object literal over several lines, and the second call has one argument. It skips:

- an object on one line, `drawTable({ columns })(rows)`, which reads well
- a second call without argument, or with several: [`applyTo`](prefer-apply-to.md) passes one
- riocuru combinators, `all({ … })(x)`, which [`no-data-last-combinator`](no-data-last-combinator.md) reports
- `f({ … })(g(x))`, which [`no-nested-curried-call`](no-nested-curried-call.md) reports

There is no automatic fix: the rule cannot know if `x` is the data or the name of an action.
