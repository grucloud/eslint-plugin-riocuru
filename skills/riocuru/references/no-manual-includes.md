# Configure a membership test once (`riocuru/no-manual-includes`)

Use `isIn` with an array or Set of accepted values.

## Formal patterns

**Bad**

```js
(x) => [A, B].includes(x);
```

**Good**

```js
isIn([A, B]);
```

## Why this rule exists

An inline array literal inside the arrow is rebuilt for each call. Configuring the predicate once removes the wrapper and lets several callers share the same choices. A string container would allow substring matches.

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
