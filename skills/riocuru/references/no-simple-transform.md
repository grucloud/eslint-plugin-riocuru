# Use the plain combinator for a transform into an array (`riocuru/no-simple-transform`)

`transform(transducer, initial)` sends each item through every step of a transducer, then adds it to `initial`. With an empty array as `initial` and a single `Transducer.map`, `Transducer.filter` or `Transducer.flatMap`, it does what `map`, `filter` or `flatMap` already do, in a longer form.

## Formal patterns

| Bad | Good, on an array |
| --- | --- |
| `transform(Transducer.map(f), [])` | `flatMap(f)`, or `map(f)` when `f` never returns an array |
| `transform(Transducer.filter(p), [])` | `filter(p)` when the items are not arrays |
| `transform(Transducer.flatMap(f), [])` | `flatMap(f)` when the arrays of `f` hold no arrays |
| `transform(Transducer.passthrough, [])` | `flatten`; on an object, `pipe(values, flatten)` |

## Why this rule exists

`transform` is for the results that do not go into a new array: a set, a string, a stream, or the items of a large or endless source, one at a time. For an array in and an array out, the plain combinator says what happens to the collection in one word, and a reader does not have to know how transducers compose.

The replacement is not always exact, so the rule reports without fixing:

- `transform` adds an array item's items to the result, like `concat`: `transform(Transducer.map((x) => [x]), [])` gives the items, where `map((x) => [x])` gives arrays. `flatMap` keeps that behavior.
- On an object, `transform` returns an array of its values, where `map` and `filter` return an object: add `values` first.

## Names of the dependencies

**Bad**

```js
const names = transform(Transducer.map(({ name }) => name), []);
```

**Good**

```js
const names = pluck("name");
```

## Odd numbers

**Bad**

```js
const odds = transform(Transducer.filter(isOdd), []);
```

**Good**

```js
const odds = filter(isOdd);
```

## When transform is the right tool

The rule leaves these alone:

- A chain of transducers: `transform(compose(Transducer.filter(isOdd), Transducer.map(square)), [])` reads each item once, without an array between the steps.
- Another container: `transform(Transducer.map(square), new Set())`, `transform(Transducer.map(toLine), "")` or a stream, `transform(Transducer.map(toLine), process.stdout)`.
- An initial array that is not empty, `[header]`, or one computed from the collection, `(rows) => [rows.length]`.
- `Transducer.forEach` and `Transducer.tryCatch`: effects, and items dropped when they fail.

## Limits

The rule recognizes `transform` and `Transducer` imported from riocuru, under any name, or through the riocuru namespace. A transducer stored in a variable, `transform(squares, [])`, is not checked.
