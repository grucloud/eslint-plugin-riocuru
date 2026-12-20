# Compose boolean predicates (`riocuru/no-logical-operators`)

Use `and` and `or` when combining tests on the same input.

## Formal patterns

**Bad**

```js
(x) => A(x) && B(x);
```

**Good**

```js
and(A, B);
```

## Why this rule exists

Repeating the argument in every call obscures which predicates participate. `and(isActive, isVerified)` names each test once and handles promise results. JavaScript logical operators can also select values. Use a separate value-selection expression when the caller needs an operand.

A conditional spread in an object literal is allowed: `{ name, ...(keyPair && { KeyName: keyPair.name }) }` adds `KeyName` only when there is a key pair. It builds an object and composes no predicate, and spreading `false` into an object adds nothing. The same spread into an array or a call is reported, since spreading `false` there throws.

## Real-world examples

**Bad**

```js
(x) => isActive(x) && isVerified(x);
```

**Good**

```js
and(isActive, isVerified);
```

**Bad**

```js
(user) => isOwner(user) || isAdmin(user);
```

**Good**

```js
or(isOwner, isAdmin);
```
