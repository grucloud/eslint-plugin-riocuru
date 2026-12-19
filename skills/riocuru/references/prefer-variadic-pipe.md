# Pass stages directly to `pipe` (`riocuru/prefer-variadic-pipe`)

Pass each stage as a separate argument. riocuru throws "Expected variadic stages" on an array of stages, and "Expected variadic tests" on an array passed to `and` or `or`. The first argument determines whether `pipe` composes functions or runs the pipeline immediately.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe([f, g])` | `pipe(f, g)` |
| `pipe(data, [f, g])` | `pipe(data, f, g)` |
| `pipe(rows, [map(f)])` | `pipe(rows, map(f))` |
| `pipe([1, 2], [map(f)])` | `pipe([1, 2], map(f))` |
| `and([f, g])` / `or([f, g])` | `and(f, g)` / `or(f, g)` |

## Why this rule exists

The bracketed form comes from rubico, where `pipe([f, g])` and `pipe(data, [f, g])` both work. In riocuru it fails when the stage is built, so the rule reports it before the code runs.

Removing the outer stage array makes it easier to see which brackets belong to a property path, a list of predicates or the input data. Each transformation remains a separate argument. A reusable pipeline and an immediate call can share the same sequence of stages.

## Examples

### Define a reusable selector

```js
// Bad
const hostEmail = pipe([get(["host", "email"]), normalizeEmail]);

// Good
const hostEmail = pipe(get(["host", "email"]), normalizeEmail);
```

The array passed to `get` describes a path and stays intact.

### Process bookings immediately

```js
// Bad
pipe(bookings, [filter(isConfirmed), map(toReceipt), sendReceipts]);

// Good
pipe(bookings, filter(isConfirmed), map(toReceipt), sendReceipts);
```

### Inspect a result before sending it

```js
// Bad
pipe(body, [JSON.stringify, tap(logPayload), end(res)]);

// Good
pipe(body, JSON.stringify, tap(logPayload), end(res));
```

A breakpoint in `logPayload` lets you inspect the serialized body before the response ends.

### Combine tests with `and` and `or`

```js
// Bad: riocuru's and throws "Expected variadic tests" when the stage is built
filter(and([isPaid, isLate]));

// Good
filter(and(isPaid, isLate));
```

Like the stages of `pipe` and the cases of `switchCase`, the tests of `and` and `or` are separate arguments.

## Scope and migration

- The rule reports a nonempty literal array of stages with zero or one preceding input. It skips named lists, sparse arrays, spreads and calls with multiple inputs. Keep `pipe(a, b, [combine, format])` when `combine` receives both inputs.
- If `f` is a function, `pipe(f, g)` defines a composition. To run `f()` and pass its result to `g`, use `pipe(f, g)()`. To pass the function itself to `g`, use `g(f)`. Known function inputs with a bracketed stage list are handled by [`riocuru/no-eager-function-pipe`](no-eager-function-pipe.md).
- The rule provides a diagnostic without an automatic fix. Check that the first argument has the intended runtime type and that the first stage is callable.
- The other pipeline rules accept both syntaxes, so code migrated from rubico gets their reports before its arrays are removed.
