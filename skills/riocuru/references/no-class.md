# riocuru/no-class

Define transformations as functions or pipelines. Use a factory when several operations share configuration.

**Bad**

```js
class Encoder {
  encode(x) {
    return g(f(x));
  }
}
const encoder = new Encoder();
const result = encoder.encode(input);
```

**Good**

```js
const encode = pipe(f, g);
const result = pipe(input, encode);
```

The pipeline removes the instance and exposes both transformations. Set a breakpoint between stages to inspect the intermediate value.

## Read an SSH packet

**Bad**

```js
const Reader = class {
  constructor(bytes) {
    this.bytes = bytes;
  }

  readUint32(offset) {
    return this.bytes.readUInt32BE(offset);
  }
};
const reader = new Reader(packet);
const lengths = pipe(offsets, map(offset => reader.readUint32(offset)));
```

**Good**

```js
const createReader = bytes => ({
  readUint32: offset => bytes.readUInt32BE(offset),
});
const reader = createReader(packet);
const lengths = pipe(offsets, map(reader.readUint32));
```

The factory captures the packet once. Its functions can be passed directly to a pipeline without losing their receiver. Explicit offsets let callers read the same field repeatedly.

The rule reports each class declaration or expression, including anonymous, nested and exported classes. Calls such as `new Map()` and `new Client(options)` remain valid. There is no automatic fix because changing a class can affect inheritance, private fields, receiver binding and callers that use `instanceof`.
