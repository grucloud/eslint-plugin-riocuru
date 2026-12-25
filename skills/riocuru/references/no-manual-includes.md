# Configure a membership test once (`riocuru/no-manual-includes`)

Use `isIn` with an array or Set of accepted values.

## Formal patterns

**Bad**

```js
(x) => [A, B].includes(x);
(x) => list.includes(x);
({ list, x }) => list.includes(x);
```

**Good**

```js
isIn([A, B]);
isIn(list);
({ list, x }) => pipe(x, isIn(list));
```

## Why this rule exists

An inline array literal inside the arrow is rebuilt for each call. Configuring the predicate once removes the wrapper and lets several callers share the same choices. A string container would allow substring matches.

A list from outside the arrow is read once, when `isIn(list)` is built. The rule ignores a list that is reassigned or declared after the arrow, and a list known to be a string.

To look for a substring, pipe the text into `includes`, or name the search with a curried helper. The rule allows it:

```js
({ name, tag }) => pipe(name, includes(tag));

const isPartOf = (text) => (part) => text.includes(part);
some(isPartOf(arn));
```

## Real-world example

**Bad**

```js
(x) => ["GET", "HEAD"].includes(x);
```

**Good**

```js
isIn(["GET", "HEAD"]);
```

**Bad**

```js
filter((service) => enabled.includes(service));
```

**Good**

```js
filter(isIn(enabled));
```

**Bad**

```js
({ path, removable }) => removable.includes(path.join("."));
```

**Good**

```js
({ path, removable }) => pipe(path, callProp("join", "."), isIn(removable));
```

**Bad**

```js
pipe(() => ["DONE", "ERROR"], includes(nextState));
```

**Good**

```js
pipe(() => nextState, isIn(["DONE", "ERROR"]));
```

**Bad**

```js
pipe(() => ["ERROR"], includes(nextState));
```

**Good**

```js
eq(nextState, "ERROR");
```
