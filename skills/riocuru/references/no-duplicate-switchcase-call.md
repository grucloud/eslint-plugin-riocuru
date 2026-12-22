# Factor out duplicate curried calls in `switchCase` (`riocuru/no-duplicate-switchcase-call`)

When a `switchCase` condition does not depend on the pipeline input (for example `() => flag`, `eq(mode, "fast")`, or `and`/`or`/`not` of those), calling the same curried function `f` in both branches constructs two stages eagerly and repeats `f`.

## Formal patterns

**Bad**

```js
switchCase(() => includeAll, exclude(a), exclude(b));
```

**Good**

```js
pipe(
  a,
  unless(() => includeAll, append(defaults)),
  exclude,
);
```

## When it is allowed

When the condition reads the pipeline input (for example `switchCase(isEmpty, append("a"), append("b"))`), both branches receive the pipeline value, so keeping `switchCase` is the natural form and the rule does not report it.
