# Describe only the fields that change (`rubico/no-manual-spread-assign`)

Use `assign` with a resolver for each field that needs a new value.

## Formal patterns

**Bad**

```js
({ A, ...rest }) => ({ ...rest, A: B(A) });
```

**Good**

```js
assign({ A: pipe([get("A"), B]) });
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
assign({ price: pipe([get("price"), roundCents]) });
```
