# Express exclusions directly (`riocuru/no-filter-not`)

Use `filterOut` with a predicate that identifies the items to discard.

## Formal patterns

**Bad**

```js
filter(not(A));
filter.deep(not(A));
```

**Good**

```js
filterOut(A);
filterOut.deep(A);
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

## Nested records

Use `filterOut.deep` to remove matching leaf properties throughout nested objects. The predicate receives the value, key and original parent.

**Bad**

```js
pipe(profile, filter.deep(not(isEmpty)));
```

**Good**

```js
pipe(profile, filterOut.deep(isEmpty));
```

This suggestion requires a predicate. Riocuru also accepts constants in `not`, while `filterOut.deep` requires a function.
