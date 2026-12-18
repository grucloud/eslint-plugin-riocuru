# Build the request before invoking a method (`riocuru/no-inline-method-argument`)

When a pipeline stage constructs an object or array for a method on a captured receiver, separate the two operations. Pass the request directly to `pipe` when it is already available.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(() => JSON.stringify({ id }), f)()` | `pipe({ id }, JSON.stringify, f)` |
| `pipe(id => JSON.stringify({ id }), f)` | `pipe(id => ({ id }), JSON.stringify, f)` |
| `pipe(x => JSON.stringify([x]))` | `pipe(x => [x], JSON.stringify)` |

## Why this rule exists

An inline call combines request construction and execution in one arrow. Separating them lets a debugger inspect the exact request before the side effect. It also makes the method reusable for requests constructed in different ways.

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

## Scope

The rule checks synchronous expression-bodied arrow stages and direct `tap` callbacks in variadic and bracketed Rubico pipelines. The receiver must be a captured identifier and the method must take one inline object or array. The rule skips dynamic and optional calls, multiple arguments, console logging and standalone callbacks. For a method on the stage input itself, see [`riocuru/no-method-wrapper`](no-method-wrapper.md).

There is no automatic fix. `client()` runs when the pipeline is built. If the client changes between requests, resolve it inside the stage with `request => client().send(request)`.

When working directly with a raw SDK instance, `ec2.modifyVpcAttribute.bind(ec2)` is another way to preserve the receiver.
