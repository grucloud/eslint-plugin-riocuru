# Drop empty defaults (`riocuru/no-empty-defaults-deep`)

`defaultsDeep(defaults)` fills the fields of an object that are missing or `undefined`, at any depth. With empty defaults, `{}` or `[]`, it fills nothing.

```js
import defaultsDeep from "rubico/x/defaultsDeep.js";
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(f, defaultsDeep({}), g)` | `pipe(f, g)` |
| `pipe([() => a, defaultsDeep({})])()` | `a` |
| `defaultsDeep(a, {})` | `a` |

## Why this rule exists

An empty default reads as if some defaults were applied. In Rubico 1.9 and 2.24, `defaultsDeep({})` only returns a shallow copy: a new top-level object that shares its nested objects. Code that treats data as immutable never needs that copy.

## Properties without defaults

**Bad**

```js
const configDefault = ({ properties }) => defaultsDeep({})(properties);
```

**Good**

```js
const configDefault = get("properties");
```

## A placeholder in a generated resource

**Bad**

```js
const configDefault = ({ otherProps }) => pipe([() => otherProps, defaultsDeep({})])();
```

**Good**

```js
const configDefault = get("otherProps");
```

## Limits

The rule reports `defaultsDeep({})`, `defaultsDeep([])` and the eager `defaultsDeep(data, {})`, for `defaultsDeep` imported from Rubico. It leaves alone defaults held in a variable, which may be empty only at runtime.

Before removing the call, check that no code mutates the result: the copy then protects the original. Mutation is what `riocuru/no-object-assign-mutation` already rules out.

The rule reports suggestions without automatically changing code or imports.
