# Sort plain object keys (`riocuru/prefer-sort-keys`)

Use `sortKeys` to copy a plain object with its top-level keys in alphabetical order. This makes the ordering explicit and keeps nested values unchanged.

## Formal patterns

**Bad**

```js
Object.fromEntries(
  Object.entries(record).sort((left, right) => left[0].localeCompare(right[0]))
);
```

**Good**

```js
pipe(record, sortKeys);
```

## Real-world example

**Bad**

```js
const sortedLabels = Object.fromEntries(
  Object.entries(labels).sort(([left], [right]) => left.localeCompare(right))
);
```

**Good**

```js
const sortedLabels = pipe(labels, sortKeys);
```

## Scope

The rule recognizes ascending, single-argument `localeCompare` calls on entry keys in expression-bodied arrow functions. It leaves value sorting, descending order, explicit locales, custom comparators and shadowed `Object` bindings alone.

Check that the input is a plain object before applying the suggestion. ESLint cannot infer the runtime type of every expression. The entries round trip drops symbol keys and creates an ordinary object. Riocuru preserves enumerable symbols and null prototypes. The rule provides no automatic fix.
