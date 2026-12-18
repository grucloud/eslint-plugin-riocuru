# Compose boolean predicates (`riocuru/no-logical-operators`)

Use `and` and `or` when combining tests on the same input.

## Formal patterns

**Bad**

```js
(x) => A(x) && B(x);
```

**Good**

```js
and([A, B]);
```

## Why this rule exists

Repeating the argument in every call obscures which predicates participate. `and([isActive, isVerified])` names each test once and handles promise results. JavaScript logical operators can also select values. Use a separate value-selection expression when the caller needs an operand.

## Real-world examples

**Bad**

```js
(x) => isActive(x) && isVerified(x);
```

**Good**

```js
and([isActive, isVerified]);
```

**Bad**

```js
(user) => isOwner(user) || isAdmin(user);
```

**Good**

```js
or([isOwner, isAdmin]);
```
