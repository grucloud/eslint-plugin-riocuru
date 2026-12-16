# Declare the fields to keep (`rubico/no-manual-pick`)

Use `pick` when a new object contains only unchanged fields from the input.

## Formal patterns

**Bad**

```js
({ A, B }) => ({ A, B });
```

**Good**

```js
pick(["A", "B"]);
```

## Why this rule exists

Destructuring and rebuilding an object duplicates each field name. With `pick`, a field can be added or removed in one place. Check how absent fields are represented if the consumer distinguishes missing properties from explicit `undefined`.

## Real-world example

**Bad**

```js
({ id, title }) => ({ id, title });
```

**Good**

```js
pick(["id", "title"]);
```
