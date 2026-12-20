# Capture the receiver in a curried helper (`riocuru/prefer-curried-method`)

When a pipeline supplies an argument to a method on an existing object, capture the object and any fixed arguments first. The returned function receives the pipeline value.

## Read a buffer at a calculated offset

```js
// Bad
pipe(start, (n) => bytes.readUInt32BE(n));

// Good
const readUInt32BE = (bytes) => (offset) => bytes.readUInt32BE(offset);

pipe(start, readUInt32BE(bytes));
```

The helper calls the method on the original buffer, preserving `this`. Passing `bytes.readUInt32BE` directly would detach it. Use [`callProp`](no-method-wrapper.md) when the buffer itself flows through the pipeline, as in `pipe(bytes, callProp("readUInt32BE", start))`.

## Configure fixed arguments once

```js
// Bad
pipe(headers, (value) => res.writeHead(200, value));

// Good
const writeHead = (res, code) => (headers) => res.writeHead(code, headers);

pipe(headers, writeHead(res, 200));
```

The stage shows the configured status code. The helper defines the argument order in one place and gives every caller a common breakpoint for inspecting the headers.

## Write a frame and keep it for the next stage

```js
// Bad
pipe(frames, encode, tap((frame) => socket.write(frame)), recordSize);

// Good
const write = (socket) => (frame) => socket.write(frame);

pipe(frames, encode, tap(write(socket)), recordSize);
```

Here `tap` preserves the encoded frame because `socket.write` returns a boolean.

## Scope

The rule checks synchronous single-parameter arrow stages and direct `tap` callbacks in variadic and array pipelines. The method must be accessed by name on a separate identifier. The parameter must appear exactly once as a direct argument. Other arguments may be literals or identifiers.

Computed and optional calls, transformed arguments, helper definitions and common global utilities such as `JSON.stringify` are excluded. For a receiver-independent operation that already accepts the input directly, pass the function itself.

There is no automatic fix. Choose a meaningful helper name and check when the receiver and fixed arguments become available. Capturing a mutable binding when building a reusable pipeline can change which value it sees later.
