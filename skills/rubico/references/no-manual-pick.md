# Declare the fields to keep (`rubico/no-manual-pick`)

Use `pick` when a new object contains only unchanged fields from the input.

## Formal patterns

| Bad | Good |
| --- | --- |
| `({ A, B }) => ({ A, B })` | `pick(["A", "B"])` |
| `(x) => ({ A: x.A, B: x.B })` | `pick(["A", "B"])` |
| `all({ A: get("A"), B: get("B") })` | `pick(["A", "B"])` |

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

## Version of an object

**Bad**

```js
const versionKey = (version) => ({ Key: version.Key, VersionId: version.VersionId });
```

**Good**

```js
const versionKey = pick(["Key", "VersionId"]);
```

## Limits

`pick` leaves out a key the object does not have, while the hand-built object and `all` set it to `undefined`: on `{ Key: "a" }`, `"VersionId" in result` is `false` with `pick`. Review code that tests for a key or compares whole objects.

The rule leaves alone:

- a value read from another key or object, a nested path, a computed or optional read, and a key with a default, `get("a", 0)`;
- a key holding `.` or `[`, which `pick` reads as a nested path;
- an object with any other property, such as a constant or a spread;
- an async arrow, or one with several parameters.
