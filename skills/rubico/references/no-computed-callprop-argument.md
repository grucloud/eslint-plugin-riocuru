# Resolve arguments before calling a method (`rubico/no-computed-callprop-argument`)

Compute the argument in a stage. Once the value is available, pass the receiver to `pipe` and invoke its method with `callProp`.

## Formal patterns

**Bad**

```js
pipe(obj, [callProp("method", f(a))]);
```

**Good**

```js
pipe(a, [
  f,
  (value) => pipe(obj, [callProp("method", value)]),
]);
```

## Why this rule exists

JavaScript evaluates `f(a)` while building the stage list. If it returns a promise, the method can receive that promise as its argument. Moving `f` into the pipeline gives Rubico a chance to await its result. You can also inspect the resolved value before the method runs.

Keep the receiver in the inner pipeline. Writing `(value) => obj.method(value)` would bypass the skill’s method-call convention.

## Real-world examples

### Serialize an HTTP response

**Bad**

```js
pipe(res, [
  tap(callProp("end", pipe(body, [
    switchCase([eq(identity, null), () => "", JSON.stringify]),
  ]))),
]);
```

**Good**

```js
pipe(body, [
  switchCase([eq(identity, null), () => "", JSON.stringify]),
  (payload) => pipe(res, [tap(callProp("end", payload))]),
]);
```

The inner `tap` preserves the response object for the caller. When the caller needs the method’s return value, use `callProp("end", payload)` directly as the inner stage.

### Generate a nonce for a response header

**Bad**

```js
pipe(res, [
  callProp("writeHead", status, { "Replay-Nonce": nextNonce() }),
]);
```

**Good**

```js
pipe([
  nextNonce,
  (nonce) => ({ "Replay-Nonce": nonce }),
  (headers) => pipe(res, [callProp("writeHead", status, headers)]),
])();
```

## What counts as an argument

The rule checks the method name and each argument, including nested objects, arrays, keys and spreads. Resolve calls, constructors, interpolated strings and conditional expressions first.

Simple arithmetic on available values can stay inline. Both `callProp("at", offset + 1)` and `callProp("slice", 0, -FINALIZE_SUFFIX.length)` are valid. In `callProp("at", offset + next())`, the call to `next()` still belongs in a preceding stage.

Literals, identifiers, ordinary property references and callbacks are valid. For example, `callProp("once", "close", () => release())` defers the call until the event fires.
