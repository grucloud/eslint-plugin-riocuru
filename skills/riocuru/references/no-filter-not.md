# Express exclusions directly (`riocuru/no-filter-not`)

Use `filterOut` with a predicate that identifies the items to discard.

## Formal patterns

**Bad**

```js
filter(not(A));
```

**Good**

```js
filterOut(A);
```

## Why this rule exists

Reading `filter(not(isArchived))` requires reversing the meaning of the predicate to determine which records survive. `filterOut(isArchived)` names the exclusion directly and keeps the predicate reusable.

## Real-world example

**Bad**

```js
filter(not(isArchived));
```

**Good**

```js
filterOut(isArchived);
```
