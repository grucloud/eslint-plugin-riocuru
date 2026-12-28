# Replace a block with a single expression (`riocuru/no-block-arrow`)

When a block only names successive results and returns the last one, compose the operations with `pipe`.

## Formal patterns

**Bad**

```js
(x) => {
  const y = A(x);
  return B(y);
};
```

**Good**

```js
pipe(A, B);
```

## Why this rule exists

The block requires the reader to follow a parameter, a local variable and a return statement to discover two operations. `pipe(A, B)` lists those operations in execution order. The rule applies to every block-bodied arrow, including factories.

## Allowed: a block of effects

A block that only holds expression statements, such as asserts and logs, names no result and returns nothing: there is nothing to compose. The braces show that the arrow is run for its effects.

```js
pipe(
  loadInvoice,
  tap((invoice) => {
    assert(invoice.id);
    logger.debug(`invoice ${invoice.id}`);
  }),
  totalLines,
);
```

An empty block, a `return`, a declaration or any other statement is still reported.

## Allowed: a single throw

`throw` is a statement, so an arrow which only throws needs a block. See [no-imperative-control-flow](no-imperative-control-flow.md#fail-with-a-function-which-only-throws).

```js
const refuseAge = ({ age }) => {
  throw new RangeError(`Wrong age: ${age}`);
};
```

## Real-world example

**Bad**

```js
(x) => {
  const y = parseInvoice(x);
  return totalLines(y);
};
```

**Good**

```js
pipe(parseInvoice, totalLines);
```

## Database factories

**Bad**

```js
const accessResource = ({ db }) => {
  const statements = {
    property: db.prepare("SELECT host_id AS hostId, status FROM properties WHERE id = ?"),
  };
  return { getProperty: (id) => statements.property.get(id) };
};
```

**Good**

```js
const statements = (db) => ({
  property: db.prepare("SELECT host_id AS hostId, status FROM properties WHERE id = ?"),
});

const accessResource = pipe(
  get("db"),
  statements,
  (queries) => ({ getProperty: (id) => queries.property.get(id) }),
);
```

The factory prepares the SQL once per resource. Each call to `getProperty` reuses the prepared statement. Extracting the SQL keeps the factory short and gives you a place to set a breakpoint before the handlers are created.
