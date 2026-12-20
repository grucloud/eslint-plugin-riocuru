# riocuru/no-function-declaration

Use a named `const` for a transformation. Use an expression-bodied arrow for a single calculation and a pipeline for a sequence of operations.

**Bad**

```js
function h(x) {
  const y = f(x);
  return g(y);
}
```

**Good**

```js
const h = pipe(f, g);
```

A declaration can hide intermediate assignments from the checks on arrow bodies. A named pipeline shows each transformation in execution order and removes the temporary variable. Each stage is also a place to set a breakpoint.

## Encode an SSH string

**Bad**

```js
export function str(value) {
  const b = Buffer.from(value);
  return join(uint(b.length), b);
}
```

**Good**

```js
const prefixLength = (bytes) => join(uint(bytes.length), bytes);
export const str = pipe(Buffer.from, prefixLength);
```

Convert to bytes before measuring the payload. For example, a single accented character can occupy two UTF-8 bytes. Inspect the buffer between stages to diagnose a length mismatch.

## Export a single calculation

**Bad**

```js
export default function increment(value) {
  return value + 1;
}
```

**Good**

```js
const increment = (value) => value + 1;
export default increment;
```

The rule checks declarations in any scope, including default exports, generators and async declarations. It leaves function expressions and object and class methods alone. The [block arrow rule](no-block-arrow.md) checks the replacement arrow body.

There is no automatic fix. A const binding is unavailable before initialization. Arrows also have lexical `this` and `arguments`, cannot be constructors, and cannot yield. Review these semantics before rewriting the function.
