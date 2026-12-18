# Declare the fields to keep (`riocuru/no-manual-pick`)

Use `pick` to keep selected fields. If the output also needs one independent value, declare the entire output in a single `all` stage.

## Formal patterns

| Bad | Good |
| --- | --- |
| `({ A, B }) => ({ A, B })` | `pick(["A", "B"])` |
| `(x) => ({ A: x.A, B: x.B })` | `pick(["A", "B"])` |
| `all({ A: get("A"), B: get("B") })` | `pick(["A", "B"])` |
| `({ A }) => ({ A, B })` | `all({ A: get("A"), B })` |
| `x => ({ A: x.A, B: 1 })` | `all({ A: get("A"), B: 1 })` |
| `pipe(pick(["A"]), set("B", 1))` | `all({ A: get("A"), B: 1 })` |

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

## Acknowledge an SQS message

**Bad**

```js
pipe(message,
  ({ ReceiptHandle }) => ({ QueueUrl, ReceiptHandle }),
  client().deleteMessage,
);
```

**Good**

```js
pipe(message,
  all({ ReceiptHandle: get("ReceiptHandle"), QueueUrl }),
  client().deleteMessage,
);
```

The delete request needs only the receipt handle and queue URL. `all` lists both fields together and leaves out the message body and ID. It also avoids building an intermediate object just to add one field.

## Scope and semantics

The rule recognizes both destructured and direct property reads. It also checks adjacent `pick` and `set` stages in bracketed and variadic pipelines. The selection must contain distinct, top-level fields. The addition must be a different field with a literal or independent identifier as its value. Overwrites, nested paths, computed updates and intervening stages are excluded. For a full input spread, see [`no-manual-spread-assign`](no-manual-spread-assign.md).

Review nullish values before changing the expression. For `{ A: null }`, Rubico 2.24.0 produces these results.

| Expression | Result |
| --- | --- |
| `x => ({ A: x.A, B: 1 })` | `{ A: null, B: 1 }` |
| `pipe(pick(["A"]), set("B", 1))` | `{ B: 1 }` |
| `all({ A: get("A"), B: 1 })` | `{ A: undefined, B: 1 }` |

For an absent field, `all` still includes the key with value `undefined`. If explicit `null` must survive, keep the direct read. Rubico calls functions in `all` as resolvers, so use a zero-argument resolver to store a function as data. The rule skips known function values and has no automatic fix.
