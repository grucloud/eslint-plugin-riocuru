# Select the input at the call site (`riocuru/no-selector-param`)

Give the consumer the selected value. Let each caller choose how to obtain it.

## Formal patterns

**Bad**

```js
const A = (select) => pipe([select, B]);
const h = A(get("C"));
```

**Good**

```js
const h = pipe(get("C"), B);
```

## Why this rule exists

A loader that accepts a selector has to build a pipeline before it can do its job. A loader that accepts an ID works directly with an ID and can also follow `get("userId")` or `get("owner.id")`. This removes a function parameter and a configuration call.

## Real-world example

**Bad**

```js
const lookup = (select) => pipe([select, loadUser]);
const loadRequestUser = lookup(get("userId"));
```

**Good**

```js
const loadRequestUser = pipe(get("userId"), loadUser);
```

## Variadic calls

The array in `select => pipe([select, loadUser])` identifies `select` as a stage. In `x => pipe(x, loadUser)`, the parameter could also be data. The plugin leaves that case to [`riocuru/no-redundant-pipe-forward`](no-redundant-pipe-forward.md) to avoid duplicate reports.
