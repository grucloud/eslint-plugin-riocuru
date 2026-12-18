# Read keys and values with Rubico (`riocuru/prefer-keys-values`)

Use `keys` and `values` from `rubico/x` instead of `Object.keys` and `Object.values`, as a call or as a stage.

```js
import keys from "rubico/x/keys.js";
import values from "rubico/x/values.js";
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `Object.keys(o)` | `keys(o)` |
| `Object.values(o)` | `values(o)` |
| `pipe(o, Object.keys, map(f))` | `pipe(o, keys, map(f))` |
| `map(Object.values)` | `map(values)` |

## Why this rule exists

`keys` and `values` read the same in every pipeline and accept every collection: they return `[]` for `null` and `undefined` where `Object.keys` throws, and list the entries of a `Map` or `Set` where `Object.keys` returns `[]`.

## Names of the configured providers

**Bad**

```js
const providerNames = pipe(get("providers"), Object.keys);
```

**Good**

```js
const providerNames = pipe(get("providers"), keys);
```

## Total of the amounts keyed by account

**Bad**

```js
const total = pipe(get("balances"), Object.values, reduce((sum, amount) => sum + amount, 0));
```

**Good**

```js
const total = pipe(get("balances"), values, reduce((sum, amount) => sum + amount, 0));
```

## Every row as a list of its cells

**Bad**

```js
const cells = map(Object.values);
```

**Good**

```js
const cells = map(values);
```

## Limits

`keys` and `values` call the value's own `keys()` or `values()` method when it has one, and differ from `Object.keys` and `Object.values` there:

| Input | `Object.keys` | `keys` |
| --- | --- | --- |
| `null`, `undefined` | throws | `[]` |
| `["a", "b"]` | `["0", "1"]` | `[0, 1]`, numbers |
| `new Map([["a", 1]])` | `[]` | `["a"]` |
| `{ keys: () => ["x"], a: 1 }` | `["keys", "a"]` | `["x"]` |

| Input | `Object.values` | `values` |
| --- | --- | --- |
| `null`, `undefined` | throws | `[]` |
| `["a", "b"]` | `["a", "b"]` | `["a", "b"]` |
| `new Map([["a", 1]])` | `[]` | `[1]` |
| `new Set(["a"])` | `[]` | `["a"]` |
| `{ values: () => ["x"], a: 1 }` | `[values, 1]`, the function first | `["x"]` |

For a plain object holding data the results are the same. Check code that reads the keys of an array as strings, or an object with a `keys` or `values` field holding a function. The values of an array are the same either way.

The rule leaves alone `Object.entries`, which Rubico has no helper for, and a local variable named `Object`.
