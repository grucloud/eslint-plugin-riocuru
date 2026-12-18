# Separate the decision from the branches (`riocuru/no-ternary`)

Use `switchCase` with a predicate and two stages for the possible outcomes.

## Formal patterns

**Bad**

```js
(x) => (A(x) ? B(x) : C(x));
```

**Good**

```js
switchCase([A, B, C]);
```

## Why this rule exists

A ternary often repeats the same argument in the condition and both branches. Passing the three functions directly removes the forwarding arrow and lets each branch be tested on its own. A pending promise is truthy in a ternary. `switchCase` waits for the decision.

## Real-world examples

**Bad**

```js
(x) => (isCached(x) ? readCache(x) : loadPage(x));
```

**Good**

```js
switchCase([isCached, readCache, loadPage]);
```

**Bad**

```js
(name) => (isBlank(name) ? "Guest" : name);
```

**Good**

```js
when(isBlank, () => "Guest");
```

riocuru takes the cases of `switchCase` as arguments: `switchCase(p, f, g)`.
