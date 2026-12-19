# Derive an updated record (`riocuru/no-object-assign-mutation`)

Use riocuru `assign` to produce an updated object while preserving the original top-level fields.

## Formal patterns

**Bad**

```js
Object.assign(A, { B: C });
```

**Good**

```js
pipe(A, assign({ B: () => C }));
```

## Why this rule exists

When `Object.assign` mutates a shared order, every reference sees the new status. A fresh record lets callers compare the before and after values. Nested objects remain shared. The rule allows attaching metadata to a newly created Error.

## Real-world example

**Bad**

```js
Object.assign(order, { status: "paid" });
```

**Good**

```js
pipe(order, set("status", "paid"));
```
