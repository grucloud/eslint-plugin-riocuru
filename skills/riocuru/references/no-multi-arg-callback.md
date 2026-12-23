# Keep the index out of the callback (`riocuru/no-multi-arg-callback`)

`map`, `filter` and the other collection functions call their callback with the item, the index and the collection, like the array methods. Do not pass them a function that reads a second argument as something else.

## Formal patterns

| Bad | Good |
|---|---|
| `map(parseInt)` | `map(Number)` or `map((x) => parseInt(x, 10))` |
| `map(fetch)` | `map((url) => fetch(url))` |
| `map(structuredClone)` | `map((x) => structuredClone(x))` |

## Why this rule exists

`parseInt` reads the index as its radix, and returns wrong numbers without an error:

```js
pipe(["1", "2", "3"], map(parseInt)); // [1, NaN, NaN]
pipe(["1", "2", "3"], map(Number)); // [1, 2, 3]
```

`fetch` and `structuredClone` read the index as their options, and throw.

## Choose between `Number` and `parseInt`

They differ on text that is not only a number: `Number("12px")` is `NaN` and `parseInt("12px", 10)` is `12`. `Number("")` is `0` and `parseInt("", 10)` is `NaN`.

## What the rule reports

- **Functions:** `parseInt`, `Number.parseInt`, `fetch` and `structuredClone`, passed directly. A local function or an import with the same name is left alone.
- **Callers:** `map`, `flatMap`, `forEach`, `filter`, `filterOut`, `some`, `every`, `find`, `findIndex`, `map.series`, `map.pool` and `forEach.series`, and the array methods, as in `texts.map(parseInt)`.

It does not report your own functions with two parameters: `map((item, index) => ...)` is often intended. A pipeline stage gets one value, so `pipe(text, parseInt)` is fine.
