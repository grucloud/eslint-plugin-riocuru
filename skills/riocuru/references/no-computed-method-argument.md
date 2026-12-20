# Compute method arguments in a stage (`riocuru/no-computed-method-argument`)

When the pipeline supplies the receiver of a method, compute the method's other arguments in a stage too. Gather them with the receiver in one `all` stage, then call the method from the gathered values.

## Formal patterns

**Bad**

```js
pipe(f, (r) => r.m(g(a)));
```

**Good**

```js
pipe(
  all({ r: f, b: () => g(a) }),
  ({ r, b }) => r.m(b),
);
```

## Why this rule exists

In `(r) => r.m(g(a))`, the value of `g(a)` exists only inside the call: no stage boundary sits between computing it and passing it on, so a `tap` cannot show it. After the `all` stage, the receiver and the argument are both values of the pipeline. A `tap` or a breakpoint can inspect them before the method runs.

The argument is still computed at each call, as in the arrow. Writing `callProp("m", g(a))` instead would compute it once, when the stage is built: [`riocuru/no-computed-callprop-argument`](no-computed-callprop-argument.md) reports that form.

The rule reports the same arguments as `no-computed-callprop-argument`: calls, constructors and conditional expressions, including those nested in objects, arrays and templates. Literals, identifiers, property reads, simple arithmetic, callbacks, and templates or `RegExp`s built from values stay inline. Only arrows with one named parameter, whose body calls a method on that parameter, are checked.

## Real-world examples

### Delete a blob from a container

**Bad**

```js
const destroy = ({ name, lives }) =>
  pipe(
    getContainerClient({ name, config, lives }),
    (containerClient) => containerClient.deleteBlob(getBlobName(name)),
  )();
```

**Good**

```js
const destroy = ({ name, lives }) =>
  pipe(
    all({
      containerClient: getContainerClient({ name, config, lives }),
      blobName: () => getBlobName(name),
    }),
    ({ containerClient, blobName }) => containerClient.deleteBlob(blobName),
  )();
```

To check which blob a destroy targets, insert a `tap` between the two stages:

```js
const destroy = ({ name, lives }) =>
  pipe(
    all({
      containerClient: getContainerClient({ name, config, lives }),
      blobName: () => getBlobName(name),
    }),
    tap(({ blobName }) => console.log("Deleting blob", blobName)),
    ({ containerClient, blobName }) => containerClient.deleteBlob(blobName),
  )();
```

### Strip the query string from a URL

The argument can depend on the receiver itself. Resolve it from the receiver inside `all`.

**Bad**

```js
const withoutQuery = (url) => url.replace(new URL(url).search, "");
```

**Good**

```js
const withoutQuery = pipe(
  all({ url: identity, search: pipe((url) => new URL(url), get("search")) }),
  ({ url, search }) => url.replace(search, ""),
);
```
