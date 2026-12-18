# Remove fields with `omit` (`riocuru/no-manual-omit`)

Use `omit` when a synchronous arrow destructures a plain record and returns the rest binding unchanged. Import `omit` from Rubico alongside `pipe` and `map`.

## Formal patterns

| Bad | Good |
| --- | --- |
| `({ a, ...rest }) => rest` | `omit(["a"])` |
| `({ a, b, ...rest }) => rest` | `omit("a", "b")` |
| `({ a: unused, ...rest }) => rest` | `omit(["a"])` |

## Why this rule exists

The destructuring arrow introduces a binding for every field it discards and another for the remaining record. A configured `omit` stage lists the excluded keys directly. This keeps the function smaller and makes the fields easy to review, especially inside a collection transform.

## Real-world examples

### Prepare a property for duplication

**Bad**

```js
const copyFields = ({ id, createdAt, ...property }) => property;
```

**Good**

```js
const copyFields = omit("id", "createdAt");
```

### Remove an internal field from each booking

**Bad**

```js
pipe(bookings, map(({ importBatchId, ...booking }) => booking), exportRows);
```

**Good**

```js
pipe(bookings, map(omit(["importBatchId"])), exportRows);
```

### Remove a key bound to a local alias

**Bad**

```js
const publicHeaders = ({ "x-trace-id": traceId, ...headers }) => headers;
```

**Good**

```js
const publicHeaders = omit(["x-trace-id"]);
```

The source key is `"x-trace-id"`. The local name `traceId` never appears in the record.

## Scope and semantics

- The rule checks single-parameter, expression-bodied arrows. It skips computed keys, defaults, nested patterns, async arrows and bodies that use the discarded values or transform the rest binding.
- Rubico treats dots and brackets in string keys as path syntax. The rule skips literal keys such as `"user.id"`.
- Object rest makes a shallow copy. Rubico 2.24.0 copies nested plain objects and arrays before removing paths. Keep object rest when callers rely on shared nested references. The rule offers no automatic fix.
- Pass data through `pipe` as described in [`riocuru/no-eager-combinator`](no-eager-combinator.md). To retain a specific set of fields, see [`riocuru/no-manual-pick`](no-manual-pick.md).
