# Configure a fixed prefix or suffix (`riocuru/no-template-prepend-append`)

Use `prepend` or `append` when the value a stage gets is at one end of a string and the rest is the same for every value.

## Formal patterns

**Bad**

```js
(x) => `A${x}`;
```

**Good**

```js
prepend("A");
```

## Why this rule exists

An arrow using a template or string concatenation binds an argument only to insert it into the string. A configured stage states which end changes and can be reused across filenames or paths.

## String concatenation with `+`

**Bad**

```js
pipe(key, digestBase64, (digest) => "SHA256:" + digest);
```

**Good**

```js
pipe(key, digestBase64, prepend("SHA256:"));
```

**Bad**

```js
(dir) => dir + "/agent";
```

**Good**

```js
append("/agent");
```

The rule looks for a nonempty string literal, a template, or a constant initialized with one of those forms. It also handles chains such as `id => base + "/" + id` and `id => id + "/" + suffix`. Use ``prepend(`${base}/`)`` and ``append(`/${suffix}`)`` when the captured values stay fixed. [`riocuru/no-string-concat`](no-string-concat.md) reports the other concatenations.

JavaScript evaluates `+` from left to right. In `x => x + 1 + "px"`, adding one may be arithmetic. Replacing the arrow with `append("1px")` would turn `2` into `"21px"` instead of `"3px"`. The rule leaves this case, ambiguous additions like `x => x + y`, and empty-string coercions alone. Calls, assignments and updates must retain their evaluation time.

## Real-world examples

**Bad**

```js
(x) => `/users/${x}`;
```

**Good**

```js
prepend("/users/");
```

**Bad**

```js
(name) => `${name}.csv`;
```

**Good**

```js
append(".csv");
```

The rest of the string can hold values the arrow captures: they are the same for every value the stage gets.

**Bad**

```js
(network) => `${network}/${prefix}`;
```

**Good**

```js
append(`/${prefix}`);
```

## A part computed at each call

`prepend(...)` and `append(...)` compute their argument once, when the stage is built. A template computes its parts at each call. When the fixed part calls a function, the rule does not report the arrow: gather the values with `all` first, then build the string.

**Bad**

```js
// The account id is read once, when the stage is built: before the provider has started, it is not known yet
prepend(`arn:aws:${service}:${config.region}:${config.accountId()}:`);
```

**Good**

```js
pipe(
  all({
    accountId: () => config.accountId(),
    id: identity,
  }),
  ({ accountId, id }) => `arn:aws:${service}:${config.region}:${accountId}:${id}`,
);
```

When the prefix comes from the input itself, gather it with `all` too, instead of closing over the input to build the stage:

**Bad**

```js
(manifests) =>
  pipe(manifests, map(get("metadata.name")), callProp("join", ", "), prepend(`${first(manifests).kind}: `));
```

**Good**

```js
pipe(
  all({
    kind: pipe(first, get("kind")),
    names: pipe(map(get("metadata.name")), callProp("join", ", ")),
  }),
  ({ kind, names }) => `${kind}: ${names}`,
);
```

## When to keep the template

- The parameter is in the middle, `` (x) => `a${x}b` ``, or used twice, `` (x) => `${x}/${x}` ``.
- The value can be an array. Since riocuru 0.7.0, `prepend` and `append` join any other value as text, like a template: `append(".js")(undefined)` is `"undefined.js"`. An array gets the item instead: `append(".js")(["a"])` is `["a", ".js"]`, where the template gives `"a.js"`.
