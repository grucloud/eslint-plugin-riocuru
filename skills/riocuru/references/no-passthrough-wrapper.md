# Pass the function directly (`riocuru/no-passthrough-wrapper`)

Use the existing function as a stage when an arrow only forwards its argument. Use `identity` when it only returns its input.

## Formal patterns

**Bad**

```js
(x) => A(x);
```

**Good**

```js
A;
```

## Why this rule exists

An extra arrow gives the reader another call to check and the debugger another frame to step through. Keep a wrapper when it binds a receiver, discards arguments or adapts a callback signature.

### Allowed: a function defined further down

A stage is read when its pipeline is built. When the function is a `const`, `let` or `var` which gets its value later, as in a recursive pipeline, passing it directly fails with a `ReferenceError`. The arrow waits for the call, and stays:

```js
const poll = pipe(
  wait,
  ask,
  switchCase(isDone, identity, (context) => poll(context)),
);
```

Inside a function, the name is read when the function runs, so the rule still reports the wrapper there.

### Built-ins that need no receiver

`Array.from`, `JSON.parse`, `Math.abs` and the other functions of `JSON`, `console`, `Math`, `Object`, `Array`, `Number`, `String` and `Buffer` work detached, so the rule reports their wrappers too. A method of another object, such as `(x) => Promise.resolve(x)` or `(x) => client.send(x)`, may need its receiver and stays.

**Bad**

```js
pipe(params, callProp("keys"), (keys) => Array.from(keys));
```

**Good**

```js
pipe(params, callProp("keys"), Array.from);
```

A stage after the first argument of `pipe` gets one value, so the wrapper adds nothing there. As a callback of another function, `map((keys) => Array.from(keys))` stays: `map` also passes the index, which `Array.from` would take as its mapping function.

`switchCase`, `when` and `unless` pass the arguments they get to each test and branch, and a composed `pipe` passes them to its first stage. When the call is itself a later `pipe` stage, or nested in one of these that is, each wrapper inside gets one value too, and the rule reports it:

**Bad**

```js
const printValue = pipe(
  () => value,
  switchCase(includes("\n"), toTemplate, (text) => JSON.stringify(text)),
);
```

**Good**

```js
const printValue = pipe(() => value, switchCase(includes("\n"), toTemplate, JSON.stringify));
```

A `switchCase` stored in a variable, `const print = switchCase(isString, (text) => JSON.stringify(text), identity)`, or passed to `map`, keeps its wrappers: its caller may pass more than one argument, and `JSON.stringify` would take a second one as its replacer.

### Preserve argument adapters

Array mappers receive the item, index and array. With `["10", "11", "12"]`, `map(parseInt)` produces `[10, NaN, 1]` because `parseInt` treats the index as its radix. Keep `map((text) => parseInt(text))` to pass only the text. This gives `[10, 11, 12]`. [`riocuru/no-multi-arg-callback`](no-multi-arg-callback.md) reports `map(parseInt)`.

### The first stage of a pipe run without input

`() => f()` usually drops the value a stage gets, and stays. The first stage of `pipe(...)()` gets no value, so there is nothing to drop: the stage is `f` itself. The rule reports `() => f()` there when `f` is a plain name called without arguments.

**Bad**

```js
pipe(
  () => createMockServer(),
  tap(callProp("listen", 0, "127.0.0.1")),
)();
```

**Good**

```js
pipe(
  createMockServer,
  tap(callProp("listen", 0, "127.0.0.1")),
)();
```

When the first stage calls a function on a constant, the constant is the pipe's input:

**Bad**

```js
pipe(() => randomBytes(9), callProp("toString", "hex"))();
```

**Good**

```js
pipe(9, randomBytes, callProp("toString", "hex"));
```

The rule reports a string, number or other literal, and a template without `${}`. It leaves a name, `() => randomBytes(size)`: the name may hold a function, which `pipe` would compose instead of running.

Keep the arrow when the pipe gets a value, `pipe(() => f(), g)(options)`, in a later stage, or for a method, `() => server.create()`, which needs its receiver.

### Nullary wrapper around a stage that already ignores its input

Two-value comparisons (`eq(a, b)`, `gt(a, b)`, `gte(a, b)`, `lt(a, b)`, `lte(a, b)`) and `pipe(() => x, ...)` already return a stage that ignores its pipeline input. Wrapping one in `() => ...()` is redundant:

**Bad**

```js
not(() => eq(options.defaultExclude, false)());
and(check, () => pipe(() => resources, some(isValid))());
```

**Good**

```js
not(eq(options.defaultExclude, false));
and(check, pipe(() => resources, some(isValid)));
```

## Real-world examples

**Bad**

```js
(x) => formatPrice(x);
```

**Good**

```js
formatPrice;
```

**Bad**

```js
(row) => row;
```

**Good**

```js
identity;
```

## Console methods inside tap

| Bad | Good |
| --- | --- |
| `tap(x => console.method(x))` | `tap(console.method)` |

**Bad**

```js
pipe(report, renderText, tap((text) => console.log(text)), saveReport);
```

**Good**

```js
pipe(report, renderText, tap(console.log), saveReport);
```

Here `tap` receives one string. Passing the global console method directly logs that string and lets `saveReport` receive it unchanged. The same applies to `console.error`, `console.warn` and `console.debug`.

Keep `tap(x => console.log("received", x))` when the callback adds context. Also keep `map(tap(x => console.log(x)))` when only the item should appear in the log. In that position `tap` forwards the index and collection too.
