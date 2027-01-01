# Immutability and objects

- **No `let` or `var` (`riocuru/no-mutable-binding`):** declare with `const` and carry state forward via `pipe`, `assign`, and `all`.
  - Bad: `let a = f(x); a = g(a);` → Good: `const a = pipe(x, f, g);`
- **No in-place mutation (`riocuru/no-object-assign-mutation`):** derive updated objects with `assign({ ... })`. Reserve `Object.assign` strictly for attaching metadata to `new Error(a)`.
  - Bad: `Object.assign(a, { b })` → Good: `pipe(a, assign({ b: () => b }))`
  - Allowed: `Object.assign(new Error(a), { status: b })`
- **Shared state in a nested object ([`riocuru/no-assign-state-mutation`](../references/no-assign-state-mutation.md)):** `assign` returns a copy. A value set later, such as a token set by `start`, goes in one nested object that all the copies share.
  - Bad: `assign({ start: (state) => () => { state.token = a; } })` → Good: `assign({ start: ({ session }) => () => { session.token = a; } })`
- **Getters do not survive a copy ([`riocuru/no-copy-spread`](../references/no-copy-spread.md)):** a spread, `Object.assign` and `assign` store the current value of a getter. Return the object itself.
- **Omit fields ([`riocuru/no-manual-omit`](../references/no-manual-omit.md)).** Replace `({ id, createdAt, ...row }) => row` with `omit(["id", "createdAt"])` or `omit("id", "createdAt")` for plain records. Check that copying nested values is acceptable. Pass data through `pipe(row, omit("id", "createdAt"))`.
- **Pick keys declaratively ([`riocuru/no-manual-pick`](../references/no-manual-pick.md)).** When the output needs only selected fields and one extra value, use one `all` stage with a getter for each selected field. Use `pick` alone for a pure selection.
  - Bad: `x => ({ id: x.id, team })` → Good: `all({ id: get("id"), team })`
  - Bad: `({ a, b }) => ({ a, b })` → Good: `pick(["a", "b"])`
  - Bad: `(x) => ({ a: x.a, b: x.b })` / `all({ a: get("a"), b: get("b") })` → Good: `pick(["a", "b"])`. `pick` leaves out a missing key, where these set it to `undefined`.
- **Update the full input ([`riocuru/no-manual-spread-assign`](../references/no-manual-spread-assign.md)).** Use `assign` for an input spread or a `() => ({ ...obj, ... })` stage inside `pipe` followed by field updates. Keep per-item computations inside resolvers.
  - Bad: `request => ({ ...request, MessageBody: "Hello" })` → Good: `assign({ MessageBody: "Hello" })`
  - Bad: `({ a, ...b }) => ({ ...b, a: f(a) })` → Good: `assign({ a: pipe(get("a"), f) })`
