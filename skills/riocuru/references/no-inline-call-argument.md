# Build the request before invoking a function or method (`riocuru/no-inline-call-argument`)

When a pipeline stage supplies an inline object, array or literal for a standalone function or a method on a captured receiver, separate the two operations. Pass the request directly to `pipe` when it is already available.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(() => JSON.stringify({ id }), f)()` | `pipe({ id }, JSON.stringify, f)` |
| `pipe(id => JSON.stringify({ id }), f)` | `pipe(id => ({ id }), JSON.stringify, f)` |
| `pipe(x => JSON.stringify([x]))` | `pipe(x => [x], JSON.stringify)` |
| `switchCase(p, x => f({ x }), g)` | `switchCase(p, pipe(x => ({ x }), f), g)` |
| `switchCase(p, f, () => g("x"))` | `switchCase(p, f, pipe(() => "x", g))` |
| `when(p, x => f([x]))` | `when(p, pipe(x => [x], f))` |
| `unless(p, () => f(0))` | `unless(p, pipe(() => 0, f))` |
| `{ run: x => f({ x }) }` | `{ run: pipe(x => ({ x }), f) }` |
| `{ a: { b: () => f(4) } }` | `{ a: { b: pipe(() => 4, f) } }` |
| `when(p, () => f(g(1)))` | `when(p, pipe(() => 1, g, f))` |
| `pipe(x => obj.f(g(x)))` | `pipe(g, obj.f)` if the method works detached |
| `pipe(() => f(cfg)(x), g)` | `pipe(() => x, f(cfg), g)` |

## Why this rule exists

An inline call combines request construction and execution in one arrow. Separating them lets a debugger inspect the exact request before the side effect. The function can then handle requests built in different ways without a wrapper.

## Send an SSH reply only when requested

**Bad**

```js
when(Boolean, () => wire.send(encodeByte(82)))
```

**Good**

```js
when(Boolean, pipe(() => 82, encodeByte, wire.send))
```

The lazy first stage supplies the message number only when the reply flag is set. Writing `pipe(82, encodeByte, wire.send)` would send immediately while constructing the conditional. Here `wire.send` captures its connection. For methods that require `this`, use a [curried helper](prefer-curried-method.md).

If a stage itself may be absent, defer construction too. For example, use `() => pipe(reader, readSshText, changePassword)` in a branch guarded by the presence of `changePassword`. Riocuru validates stages when building the pipeline.

## Build the login request only when an identity exists

**Bad**

```js
switchCase(
  () => Boolean(options.identity),
  () => loginKey({ key: encodePublicKey(options.identity.publicKey), sign }),
  false,
);
```

**Good**

```js
switchCase(
  () => Boolean(options.identity),
  pipe(
    () => ({ key: encodePublicKey(options.identity.publicKey), sign }),
    loginKey,
  ),
  false,
);
```

The first stage builds the request only if the predicate succeeds. An eager `pipe({ key: ... }, loginKey)` would access `options.identity.publicKey` while constructing the conditional, even when the identity is absent. The same lazy pattern applies to the fallback and to the action in `when` or `unless`.

## Prepare a signing request inside a nested callback

**Bad**

```js
const options = {
  identity: {
    sign: (data) => signature({ key: privateKey, data }),
  },
};
```

**Good**

```js
const options = {
  identity: {
    sign: pipe((data) => ({ key: privateKey, data }), signature),
  },
};
```

The callback builds a fresh request each time it receives data. The signing function remains a separate stage, so the request builder can be tested independently. Avoid logging private keys.

The rule checks arrow functions assigned directly to object properties at any nesting depth, including objects supplied to other functions. It skips method definitions and callbacks such as `client => client.send({ id })` where the callback supplies the receiver.

## Load a configuration file on demand

```js
// Bad
const connection = pipe(() => limaFile("debian/ssh.config"), parseConfig);

// Good
const connection = pipe(() => "debian/ssh.config", limaFile, parseConfig);
```

Keeping the first stage lazy defers the file read until `connection()` runs. The path can be inspected before the read.

## Preserve the input during a side effect

```js
// Bad
pipe(tap(({ name }) => ssh(`systemctl is-active ${name}.service`)), inspect);

// Good
pipe(tap(pipe(({ name }) => `systemctl is-active ${name}.service`, ssh)), inspect);
```

The inner pipeline constructs the command and waits for SSH. The outer pipeline passes the original object to `inspect`.

## Parse command-line options

**Bad**

```js
pipe(() => parseArgs({ allowPositionals: true }), main)();
```

**Good**

```js
pipe({ allowPositionals: true }, parseArgs, main);
```

The options are already available when the CLI starts. Pass them directly to `pipe` so `parseArgs` and `main` each have their own stage.

For a reusable pipeline that needs fresh options on every call, keep the factory as a separate stage.

```js
const parseAndRun = pipe(() => ({ allowPositionals: true }), parseArgs, main);
```

## Submit a batch

**Bad**

```js
pipe(record, row => sendBatch([row]), readReceipt);
```

**Good**

```js
pipe(record, row => [row], sendBatch, readReceipt);
```

## Build a VPC request with a GruCloud client

**Bad**

```js
pipe((VpcId) => ec2.modifyVpcAttribute({
  VpcId,
  EnableDnsHostnames: { Value: true },
}));
```

**Good**

```js
pipe(
  (VpcId) => ({ VpcId, EnableDnsHostnames: { Value: true } }),
  client().modifyVpcAttribute,
);
```

The GruCloud client factory exposes standalone functions. For example, a minimal adapter for an existing SDK instance named `ec2` can capture the receiver inside the factory.

```js
const client = () => ({
  modifyVpcAttribute: (request) => ec2.modifyVpcAttribute(request),
});
```

The arrow calls the method on `ec2`, so the SDK can access `this.send`. Returning the raw SDK instance from `client()` alone would still detach the method when the pipeline invokes it.

## Receive a message immediately

**Bad**

```js
pipe(() => client.receiveMessage({ QueueUrl }), get("Messages", []))();
```

**Good**

```js
pipe({ QueueUrl }, client().receiveMessage, get("Messages", []));
```

When a reusable stage must create a new request each time, keep the factory and return the pipeline without invoking it.

```js
const read = (QueueUrl) => pipe(
  () => ({ QueueUrl }),
  client().receiveMessage,
  get("Messages", []),
);
```

## Describe a VPC from its ID

**Bad**

```js
pipe(id, (VpcId) => client.describeVpcs({ VpcIds: [VpcId] }), get("Vpcs"));
```

**Good**

```js
pipe(
  id,
  (VpcId) => ({ VpcIds: [VpcId] }),
  tap(inspectRequest),
  client().describeVpcs,
  get("Vpcs"),
);
```

Set a breakpoint in `inspectRequest` to check the list of IDs before sending the request.

## Keep a side effect inside `tap`

**Bad**

```js
pipe(url, tap((QueueUrl) => client.purgeQueue({ QueueUrl })), verifyQueue);
```

**Good**

```js
pipe(
  url,
  tap(pipe((QueueUrl) => ({ QueueUrl }), client().purgeQueue)),
  verifyQueue,
);
```

The inner pipeline waits for the purge. The outer pipeline passes the original URL to `verifyQueue`.

## Handle parsing and execution errors

**Bad**

```js
tryCatch(
  pipe(() => parseArgs({ allowPositionals: true }), main),
  handleError
)();
```

**Good**

```js
pipe(
  { allowPositionals: true },
  tryCatch(pipe(parseArgs, main), handleError)
);
```

Pass the options to the outer pipeline. Wrapping the inner pipeline in `tryCatch` lets `handleError` catch errors from both `parseArgs` and `main`.

## Pipe data into a configured curried stage

**Bad**

```js
pipe(
  () =>
    createEndpoint({
      packageName: model.package,
      entryPoint: model.client,
    })(config),
  run,
);
```

**Good**

```js
pipe(
  () => config,
  createEndpoint({
    packageName: model.package,
    entryPoint: model.client,
  }),
  run,
);
```

Supply `config` in its own stage so `createEndpoint({ ... })` sits directly in the pipeline instead of being called data-last inside a zero-parameter arrow.

## Constant error messages

Keep a direct failure branch such as `switchCase(ok, proceed, () => fail("Unexpected authentication response"))`. The arrow already defers the failure until the branch runs. A computed message such as `fail(reason())` still has a separate operation to inspect.

## Scope

The rule checks synchronous expression-bodied arrow stages and direct `tap` callbacks in variadic and bracketed pipelines. It also checks result branches and the fallback of `switchCase`, the action in `when` and `unless`, and direct `tap` callbacks in those positions. Predicates are excluded. Calls with spread arguments are skipped when the branch positions are uncertain. The call must take exactly one nested call, inline object, array, string, number, boolean, `null` or template literal. Both static and interpolated templates qualify. Regular expressions and BigInt literals are excluded. The callee can be a standalone identifier or a method on a captured identifier. A function supplied by the stage input, as in `pipe(send => send({ id }))`, must stay inside the stage because it is unavailable when the pipeline is built. The rule skips dynamic and optional calls, multiple arguments, console logging and standalone callbacks outside the checked positions. For a method on the stage input itself, see [`riocuru/no-method-wrapper`](no-method-wrapper.md).

The simple form `x => f(g(x))` is covered by [`no-nested-call-arrow`](no-nested-call-arrow.md). A pipeline resolves an intermediate promise before passing its result on. Preserve the nested call when the outer function must receive the promise itself, as with `assert.rejects` and `assert.doesNotReject`, which the rule exempts. It also exempts riocuru combinators configuring a stage (such as `{ dependencyId: () => get("AcceleratorAttributes.FlowLogsS3Bucket") }`, `() => pick(["a", "b"])`, or `() => omit(["id"])`).

There is no automatic fix. `client()` runs when the pipeline is built. If the client changes between requests, resolve it inside the stage with `request => client().send(request)`.

When working directly with a raw SDK instance, `ec2.modifyVpcAttribute.bind(ec2)` is another way to preserve the receiver.
