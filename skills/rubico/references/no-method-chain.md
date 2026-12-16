# Expose each method as a stage (`rubico/no-method-chain`)

Use a separate `callProp` stage for each transformation in a method chain.

## Formal patterns

**Bad**

```js
(x) => f(x).trim().toLowerCase();
```

**Good**

```js
pipe([f, callProp("trim"), callProp("toLowerCase")]);
```

## Why this rule exists

A chain such as `normalize(path).split("/").join("-")` hides the segments inside one expression. Separate stages let you inspect the segments without splitting the function into temporary assignments. Mutating methods such as `sort` still mutate their receiver.

## Real-world examples

**Bad**

```js
(x) => readTitle(x).trim().toLowerCase();
```

**Good**

```js
pipe([readTitle, callProp("trim"), callProp("toLowerCase")]);
```

**Bad**

```js
(path) => normalize(path).split("/").join("-");
```

**Good**

```js
pipe([normalize, callProp("split", "/"), callProp("join", "-")]);
```
