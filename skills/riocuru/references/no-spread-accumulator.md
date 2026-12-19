# Map instead of spreading the accumulator (`riocuru/no-spread-accumulator`)

A `reduce` that only spreads its accumulator and adds one item or one key does the work of `map`. Use `map`, and `Object.fromEntries` to build an object.

## Formal patterns

| Bad | Good |
| --- | --- |
| `reduce((acc, x) => [...acc, f(x)], [])` | `map(f)` |
| `reduce((acc, x) => ({ ...acc, [k(x)]: v(x) }), {})` | `pipe(map((x) => [k(x), v(x)]), Object.fromEntries)` |

The rule also reports the native `xs.reduce(...)` with these reducers, and an initial value given as a function, `() => []` or `() => ({})`.

## Why this rule exists

`map` says that each item gives one result. A `reduce` makes the reader check that the accumulator is only appended to.

The spread also copies the whole accumulator for each item: n items cost n² copies. `map` and `Object.fromEntries` build the result once.

## The messages of the failed dependencies

**Bad**

```js
const errorMessage = pipe(
  pluck("error"),
  reduce((acc, value) => [...acc, value.message], []),
  callProp("join", "\n"),
);
```

**Good**

```js
const errorMessage = pipe(pluck("error"), pluck("message"), callProp("join", "\n"));
```

## Tags from a list of key and value pairs

**Bad**

```js
const tagsOf = reduce((acc, tag) => ({ ...acc, [tag.Key]: tag.Value }), {});
```

**Good**

```js
const tagsOf = pipe(
  map((tag) => [tag.Key, tag.Value]),
  Object.fromEntries,
);
```

## An empty entry for each identity

**Bad**

```js
const identitiesOf = reduce((acc, id) => ({ ...acc, [id]: {} }), {});
```

**Good**

```js
const identitiesOf = pipe(
  map((id) => [id, {}]),
  Object.fromEntries,
);
```

## Limits

The two forms give the same result for an array. They differ elsewhere:

- `map` keeps the type of its input: an object gives an object and a `Set` a `Set`, where `reduce` gives an array or an object in both cases. Convert first with `values` when the input is not an array.
- `map` runs an async mapper on every item at once and waits for all of them. `reduce` runs one item after the other. To keep the order of side effects, use `map.series`.
- With duplicate keys, the last value wins in both cases.

The rule leaves alone:

- a reducer that reads the accumulator elsewhere, such as `[...acc, size(acc)]`;
- a reducer that uses the index, has a destructured accumulator, or is async;
- an initial value that is not empty, and a reducer that prepends, spreads the item, or merges `{ ...acc, ...value }`.
