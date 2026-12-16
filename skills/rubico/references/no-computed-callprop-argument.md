# Resolve arguments before calling a method (`rubico/no-computed-callprop-argument`)

Compute the argument in a stage. When the receiver is fixed, capture it in a named function that accepts the resolved argument.

## Formal patterns

**Bad**

```js
pipe(obj, [callProp("send", f(a))]);
```

**Good**

```js
const send = (obj) => (value) => obj.send(value);

pipe(a, [f, send(obj)]);
```

## Why this rule exists

JavaScript evaluates `f(a)` while building the stage list. If it returns a promise, the method can receive that promise as its argument. Moving `f` into the pipeline gives Rubico a chance to await its result. You can also inspect the resolved value before the method runs.

A named stage keeps the method bound to its receiver and avoids opening a second pipeline for one call. Use [`callProp`](no-method-wrapper.md) when the receiver itself flows through the pipeline.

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
const end = (res) => (body) => res.end(body);

pipe(body, [
  switchCase([eq(identity, null), () => "", JSON.stringify]),
  end(res),
]);
```

The stage returns the result of `res.end(body)`, which is the response in Node.js. Use `tap(end(res))` only if the next stage needs the serialized body.

### Generate a nonce for a response header

**Bad**

```js
pipe(res, [
  callProp("writeHead", status, { "Replay-Nonce": nextNonce() }),
]);
```

**Good**

```js
const writeHead = (res, status) => (headers) => res.writeHead(status, headers);

pipe([
  nextNonce,
  (nonce) => ({ "Replay-Nonce": nonce }),
  writeHead(res, status),
])();
```

## What counts as an argument

The rule checks the method name and each argument, including nested objects, arrays, keys and spreads. Resolve calls, constructors, interpolated strings and conditional expressions first.

Simple arithmetic on available values can stay inline. Both `callProp("at", offset + 1)` and `callProp("slice", 0, -FINALIZE_SUFFIX.length)` are valid. In `callProp("at", offset + next())`, the call to `next()` still belongs in a preceding stage.

Literals, identifiers, ordinary property references and callbacks are valid. For example, `callProp("once", "close", () => release())` defers the call until the event fires.
