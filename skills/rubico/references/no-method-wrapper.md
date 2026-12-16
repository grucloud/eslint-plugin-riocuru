# Call a method on the current value (`rubico/no-method-wrapper`)

Configure `callProp` with the method name and any fixed arguments.

## Formal patterns

**Bad**

```js
(x) => x.A(B);
```

**Good**

```js
callProp("A", B);
```

## Why this rule exists

The arrow in `x => x.slice(1)` exists only to name the receiver. `callProp("slice", 1)` keeps the receiver implicit and calls its method with the correct `this`. Use a [separate stage to resolve computed arguments](no-computed-callprop-argument.md) before configuring the method.

## Real-world examples

**Bad**

```js
(x) => x.slice(1);
```

**Good**

```js
callProp("slice", 1);
```

**Bad**

```js
(x) => x.split("/");
```

**Good**

```js
callProp("split", "/");
```

**Bad**

```js
(x) => x.endsWith(".json");
```

**Good**

```js
callProp("endsWith", ".json");
```
