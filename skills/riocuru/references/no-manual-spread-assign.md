# Describe only the fields that change (`riocuru/no-manual-spread-assign`)

Use `assign` when the output keeps the input record and updates fields. Supply fixed values directly and compute per-item values with resolvers.

## Formal patterns

**Bad**

```js
({ A, ...rest }) => ({ ...rest, A: B(A) });
```

**Good**

```js
assign({ A: pipe(get("A"), B) });
```

**Bad**

```js
x => ({ ...x, status: "sent" });
```

**Good**

```js
assign({ status: "sent" });
```

**Bad**

```js
pipe(
  () => ({ ...options, typesExclude: computeTypesExclude(options) }),
  render,
);
```

**Good**

```js
pipe(
  options,
  assign({ typesExclude: computeTypesExclude }),
  render,
);
```

## Allowed: renaming or dropping a key

`assign` keeps every key of the input. When a destructured key is missing from the output, renamed or dropped, the rule does not report the arrow:

```js
({ Arn, ...other }) => ({ CertificateAuthorityArn: Arn, ...other });
```

## Why this rule exists

Rest destructuring and spreading force readers to reconstruct which fields survive. A resolver isolates the change and can be tested on its own. Each resolver reads the original record. Use another `assign` when a calculation depends on an updated field.

## Real-world example

**Bad**

```js
({ price, ...rest }) => ({ ...rest, price: roundCents(price) });
```

**Good**

```js
assign({ price: pipe(get("price"), roundCents) });
```

## Create a new receipt on each delivery

**Bad**

```js
message => ({ ...message, visibleAt, ReceiptHandle: randomUUID() });
```

**Good**

```js
assign({ visibleAt, ReceiptHandle: () => randomUUID() });
```

The resolver generates a fresh receipt for every message. Calling `randomUUID()` while configuring `assign` would reuse a single receipt across deliveries. The zero-argument arrow also prevents the message from being passed as UUID options.

## Scope and semantics

For whole-input spreads, the first property must spread the arrow parameter. At least one ordinary field must follow. A trailing spread, as in `x => ({ status: "sent", ...x })`, allows the input to overwrite the new value, so the rule skips it. It also skips copies without updates, multiple spreads, computed keys, duplicate fields and accessors.

Use this pattern for plain records. riocuru calls function values as resolvers and awaits promises. Review evaluation order and wrap functions intended as data. Use [`pick` for a pure selection and `all` for a selection with an added value](no-manual-pick.md).
