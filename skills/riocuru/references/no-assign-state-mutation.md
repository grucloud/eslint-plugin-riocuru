# Keep what changes in a nested object (`riocuru/no-assign-state-mutation`)

`assign` returns a copy of its input. A resolver that writes to a field of its input later, such as from a `start` function, changes one copy, and the functions built by the other stages read another one.

## Formal patterns

| Bad | Good |
| --- | --- |
| `assign({ f: (s) => () => { s.a = 1; } })` | `assign({ f: ({ session }) => () => { session.a = 1; } })` |

## Why this rule exists

The write succeeds and nothing throws, but the value is missing where it is read. A provider starts without an error, then sends its requests with no token.

`assign` copies only the first level. A nested object is the same one in every copy, so all the stages see a write to its fields.

## A token set by start

**Bad**

```js
const provider = pipe(
  () => ({ token: undefined }),
  assign({ getToken: (state) => () => state.token }),
  assign({ start: (state) => () => { state.token = "abc"; } }),
)();

provider.start();
provider.getToken(); // undefined
```

**Good**

```js
const provider = pipe(
  () => ({ session: { token: undefined } }),
  assign({ getToken: ({ session }) => () => session.token }),
  assign({ start: ({ session }) => () => { session.token = "abc"; } }),
)();

provider.start();
provider.getToken(); // "abc"
```

## Scope

The rule reports an assignment, `++`, `--` and `delete` on a field of the parameter of an `assign` resolver, at any depth of nested functions. A write to a nested field, such as `state.session.token`, is allowed.

`all` passes its input itself to the resolvers, so the rule leaves it alone. It cannot see a write made by another function that receives the state, nor one in a `tap` after `assign`. Test that a value set by `start` is visible from the outside.
