# `riocuru/prefer-all`

Use `all` when a single input supplies several independent fields of a new object. Each resolver receives the same input. Use `identity` to preserve it, `get` to select a field, and a named function to compute a value.

## Why

The object describes how each output field is produced. Passing functions directly removes repeated arguments and makes each derivation independently testable. A breakpoint in a resolver isolates one field without interrupting the design of the surrounding pipeline.

## Preserve the input and derive a second value

```js
// Bad
const keyPair = (privateKey) => ({
  privateKey,
  publicKey: createPublicKey(privateKey),
});

// Good
const keyPair = all({ privateKey: identity, publicKey: createPublicKey });
```

## Turn an eager pipeline into a lazy field resolver

```js
// Bad
const agentIdentity = (key) => ({
  key,
  algorithm: pipe(key, createSshReader, readSshText),
});

// Good
const agentIdentity = all({
  key: identity,
  algorithm: pipe(createSshReader, readSshText),
});
```

Each resolver receives the key. `identity` preserves the original bytes. The lazy pipeline creates a reader for that key and reads its algorithm. A breakpoint in `readSshText` isolates the parsing step.

When the eager pipeline starts from a property, select that property first. For a single transformation on the entire input, pass the function directly.

```js
// Bad
const describeFile = (file) => ({
  checksum: pipe(file, digest),
  label: pipe(file.name, trim, uppercase),
});

// Good
const describeFile = all({
  checksum: digest,
  label: pipe(get("name"), trim, uppercase),
});
```

The rule recognizes both variadic and array pipelines. It skips lazy compositions, unrelated inputs and pipelines whose later stages reference the original parameter. For example, removing the outer arrow from `x => ({ x, label: pipe(x, format, text => prefix(x, text)) })` would leave `x` undefined inside the last stage.

## Select, transform and add a constant

```js
// Bad
const summary = (user) => ({
  owner: user.id,
  label: formatName(user.name),
  active: true,
});

// Good
const summary = all({
  owner: get("id"),
  label: pipe(get("name"), formatName),
  active: true,
});
```

## Compute fields in a zero-parameter pipeline stage

```js
// Bad
pipe(() => ({ text: formatHeader(title), command: run }), execute);

// Good
pipe(all({ text: () => formatHeader(title), command: () => run }), execute);
```

## Keep shorthand fields

Keep object shorthand when the remaining fields are constants. It also preserves callbacks without invoking them.

```js
// Bad — unnecessary resolvers
all({ root, one, two: identity });

// Good
(two) => ({ root, one, two });
(peer) => ({ wire, peer, local: 0 });
```

When a derived field requires `all`, wrap any callback that must remain a value in a resolver such as `() => execute`.

## Scope

The rule checks synchronous, single-parameter expression arrows returning at least two distinct static fields. It recognizes direct input references, flat destructuring, property paths, unary calls and eager Riocuru pipelines on the input or its fields, and accompanying constants. It skips spreads, computed keys and method calls.

Use [`prefer-obj-of`](prefer-obj-of.md) for a single input field. [`no-manual-pick`](no-manual-pick.md) handles unchanged selections and selections with one additional constant.

Review each suggestion manually. `all` resolves promises, and independent asynchronous operations may overlap. Keep operations that depend on earlier results in successive pipeline stages. Check that null-safe access with `get` is appropriate before replacing a direct property read.
