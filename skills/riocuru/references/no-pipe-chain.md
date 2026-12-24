# Keep continuations inside the pipeline (`riocuru/no-pipe-chain`)

Use `pipe` for the next operation and `tryCatch` for recovery. This applies to calls to ordinary functions, methods and named pipelines as well as direct `pipe` calls.

## Formal patterns

| Bad | Good |
| --- | --- |
| `f(a).then(g)` | `pipe(a, f, g)` |
| `f(a).catch(recover)` | `pipe(a, tryCatch(f, recover))` |
| `pipe(a, f).then(g)` | `pipe(a, f, g)` |
| `f(a).then(g).catch(recover)` | `pipe(a, tryCatch(pipe(f, g), recover))` |

## Why this rule exists

`pipe` passes the resolved value to the next stage whether a function returns a plain value or a promise. Keeping the steps together makes it easy to inspect an intermediate result by inserting `tap` or placing a breakpoint in its callback. A separate promise chain assumes the previous operation always returns a thenable.

## Create a VPC and inspect its ID

**Bad**

```js
client.createVpc(request).then(({ Vpc }) => console.log(Vpc.VpcId));
```

**Good**

```js
pipe(
  request,
  client().createVpc,
  get("Vpc.VpcId"),
  tap((id) => console.log(id)),
);
```

Here `client()` exposes a standalone operation using the [GruCloud client factory pattern](no-inline-call-argument.md#build-a-vpc-request-with-a-grucloud-client). The logging stage preserves the ID for subsequent stages.

## Limit recovery to the work that can fail

**Bad**

```js
readText(path).then(parseCSV).catch(useDefaults);
```

**Good**

```js
pipe(path, tryCatch(pipe(readText, parseCSV), useDefaults));
```

This handles both reading and parsing failures. If only the read should recover, use `pipe(path, tryCatch(readText, defaultCSV), parseCSV)` instead. `tryCatch` also catches synchronous exceptions and passes the original inputs after the error. Review handlers that depend on argument count or promise timing.

## Cleanup and scope

[`riocuru/no-finally`](no-finally.md) reports `.finally()`. Clean up with the third argument of `tryCatch`:

```js
pipe(request, tryCatch(pipe(client().createVpc, saveVpc), undefined, () => ec2.destroy()));
```

The rule checks the immediate receiver of each call, including optional calls and static bracket access such as `run()["then"](next)`. It leaves `promise.then(next)`, dynamic keys, and property reads such as `run().then` alone. The check is syntactic and can match non-Promise APIs with these method names. It does not rewrite code automatically.
