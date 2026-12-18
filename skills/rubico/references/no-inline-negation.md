# Negate the predicate directly (`riocuru/no-inline-negation`)

Pass a predicate to `not` instead of writing an arrow that calls it and negates the result.

## Formal patterns

**Bad**

```js
(x) => !A(x);
```

**Good**

```js
not(A);
```

## Why this rule exists

A promise is truthy even when it will resolve to false. Applying `!` to that promise immediately yields false. `not(hasPermission)` waits for the decision and removes the parameter and forwarding call.

## Real-world examples

**Bad**

```js
(x) => !hasPermission(x);
```

**Good**

```js
not(hasPermission);
```

**Bad**

```js
() => !maintenance;
```

**Good**

```js
not(() => maintenance);
```
