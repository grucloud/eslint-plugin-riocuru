# Derive arguments from one input (`riocuru/prefer-all-arguments`)

When several arguments come from the same input, use `all` to compute them in one stage. Give each result a name and let the next function accept a single object. This separates preparation from execution and makes the complete argument set visible at a breakpoint.

## Formal pattern

**Bad**

```js
const h = (x) => f(x, g(x));
```

**Good**

```js
const h = pipe(all({ x: identity, y: g }), f);
```

Both fields receive the same input. For this rewrite, change the signature of `f` from `(x, y)` to `({ x, y })`. The first version passes two positional arguments. The second passes one object whose fields name the values.

## Save text and its length

```js
// Bad
const saveText = text => save(text, size(text));

// Good
const saveText = pipe(
  all({ text: identity, length: size }),
  save,
);
```

For `saveText("hello")`, the second version calls `save({ text: "hello", length: 5 })`. Update `save` to accept that object.

## Prepare an SSH agent request

**Bad**

```js
const prepare = (socket) => agentRequest(socket, stream(socket));
```

**Good**

```js
const prepare = pipe(all({ socket: identity, read: stream }), agentRequest);
```

The SSH helper now accepts `{ socket, read }`. Each call to `prepare` creates one reader for its socket.

## Combine independent transformations

```js
// Bad
const indexFile = pipe(load, file => save(digest(file), summarize(file)));

// Good
const indexFile = pipe(
  load,
  all({ checksum: digest, summary: summarize }),
  save,
);
```

The second version assumes `save` accepts one object. For an external API with a fixed signature, keep the positional call in a small adapter such as `({ checksum, summary }) => save(checksum, summary)`.

## Preserve byte order

```js
// Bad
const encode = pipe(Buffer.from, bytes => concatBytes(encodeUint32(bytes.length), bytes));

// Good
const encode = pipe(
  Buffer.from,
  all([pipe(size, encodeUint32), identity]),
  Buffer.concat,
);
```

The first resolver encodes the byte count. The second preserves the payload. The array fixes their order for `Buffer.concat`.

## Scope

The rule checks synchronous expression arrows with one identifier parameter and a direct call to a named function. Every argument must use that input or a property of it. At least one must be a unary transformation or an eager Riocuru pipeline. The rule skips method calls, recognized Riocuru combinators, optional calls, spreads and unrelated arguments.

For `x => f(x, y)`, a fixed `y` belongs in a [curried helper](prefer-curried-function.md) when the API permits it. For an arrow returning an object, see [`prefer-all`](prefer-all.md).

Review suggestions manually. `all` resolves promises and may run independent asynchronous operations concurrently. Preserve sequential execution when one operation depends on another.
