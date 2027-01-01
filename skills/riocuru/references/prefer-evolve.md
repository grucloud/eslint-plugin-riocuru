# Update fields from their own value with evolve (`riocuru/prefer-evolve`)

`evolve({ key: f })` returns a copy of an object where each function receives the value of its own field. `assign` gives every function the whole object, so an update names the field twice.

The recommended configuration reports a warning. The rule has **no autofix**, as `evolve` skips a missing field and `assign` adds it. `evolve` needs Riocuru 0.24.0 or later: with an older version, turn the rule off with `"riocuru/prefer-evolve": "off"`.

## Formal patterns

| Bad | Good |
| --- | --- |
| `assign({ a: pipe(get("a"), f) })` | `evolve({ a: f })` |
| `assign({ a: pipe(get("a"), f, g) })` | `evolve({ a: pipe(f, g) })` |
| `assign({ a: ({ a }) => a + 1 })` | `evolve({ a: (a) => a + 1 })` |

## Clean a product

**Bad**

```js
const clean = assign({
  name: pipe(get("name"), trim),
  price: pipe(get("price"), Number),
});
```

**Good**

```js
const clean = evolve({ name: trim, price: Number });
```

## Update an optional field

**Bad**

```js
const sortTags = when(get("tags"), assign({ tags: pipe(get("tags"), sortBy("key")) }));
```

**Good**

```js
const sortTags = evolve({ tags: sortBy("key") });
```

`evolve` skips a missing field, so the test is not needed. Keep it when the field can be `null`, `undefined` or empty and the function does not accept that.

## Check before applying

- **Missing fields:** `evolve` does not call the function and does not add the field. `assign` calls it with `undefined` and adds the result. Keep `assign` when the function gives a default value.
- **Required fields:** do not keep `assign` only because its function throws on `undefined`. Check the field, then use `evolve`:

```js
const parsePolicy = pipe(
  tap(({ policy }) => {
    assert(policy, "policy is required");
  }),
  evolve({ policy: JSON.parse }),
);
```

- **Missing input:** `evolve` returns `null` or `undefined` as it is, while `assign` builds a new object.
- **Same object:** when the input has none of the fields, `evolve` returns the input itself, not a copy.

## Limits

The rule reports an `assign` when each of its fields is computed from the same field, with `pipe(get(key), ...)` or `({ key }) => ...`.

It leaves alone:

- an `assign` where one field reads another one: `evolve` cannot compute it;
- a default value, `get("name", "")` or `({ name = "" }) => ...`, which applies to a missing field;
- a key holding `.` or `[`: `get` reads it as a path, and `evolve` as a plain key;
- computed keys, methods and spreads;
- a nested constant, `assign({ order: pipe(get("order"), assign({ status: () => status })) })`, which [`prefer-set`](prefer-set.md) reports.
