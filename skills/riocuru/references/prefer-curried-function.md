# Configure fixed arguments before passing a stage (`riocuru/prefer-curried-function`)

When a function receives the pipeline input alongside fixed arguments, configure those arguments first. Return a unary function that accepts the changing value. This keeps the calling pipeline short and gives the operation a reusable name.

## Formal pattern

**Bad**

```js
const f = (x, y) => g(x, y);
const h = pipe(a, (x) => f(x, y));
```

**Good**

```js
const f = (y) => (x) => g(x, y);
const h = pipe(a, f(y));
```

Here `y` is fixed when the pipeline is built. The stage returned by `f(y)` receives the result of `a` as `x`. This removes the forwarding arrow from the pipeline.

## Configure a local function

```js
// Bad
const describe = (value, unit) => `${value} ${unit}`;
const duration = pipe(round, value => describe(value, "ms"));

// Good
const describe = unit => value => `${value} ${unit}`;
const duration = pipe(round, describe("ms"));
```

Update every caller when changing a local signature. Calling `describe("ms")` on the original two-argument function would execute it immediately.

## Adapt an external API

```js
// Bad
const readText = pipe(expand, path => readFile(path, "utf8"));

// Good
const readWithEncoding = encoding => path => readFile(path, encoding);
const readText = pipe(expand, readWithEncoding("utf8"));
```

The adapter supplies the path and encoding in the order required by Node. Reading starts when the pipeline produces a path.

## Wait for an event

```js
// Bad
pipe(server, tap(s => once(s, "listening")), runTests);

// Good
const waitFor = event => server => once(server, event);
pipe(server, tap(waitFor("listening")), runTests);
```

The callback returns the promise from `once`. The pipeline waits for the event and passes the original server to `runTests`.

When the pipeline carries an object, select the property first:

```js
// Bad
tap(({ server }) => once(server, "listening"))

// Good
tap(pipe(get("server"), waitFor("listening")))
```

## Pass fixed options to a collection callback

**Bad**

```js
const compareOne = ({ client, region }) => checkEndpoint(client, region);
pipe(regions, forEach(region => compareOne({ ...options, region })));
```

**Good**

```js
const compareOne = ({ client }) => region => checkEndpoint(client, region);
pipe(regions, forEach(compareOne(options)));
```

The outer call captures the client once. The returned function receives each
region from `forEach`. A direct caller now uses `compareOne(options)(region)`.

The same pattern applies to `map(id => load({ ...config, id }))` and
`filter(item => matches({ ...criteria, item }))`. The rule requires exactly
one spread of a fixed identifier followed by the callback parameter as a
shorthand property. It skips renamed or computed fields, additional properties,
spreads derived from the item, and native array methods.

## Scope

For positional arguments, the rule checks synchronous expression arrows in variadic or array pipelines and their direct `tap` callbacks. A named function must receive the input exactly once as a positional argument. The remaining arguments must be identifiers or literals. The input may appear in any position. The arrow may also destructure one property of the input, `({ server }) => once(server, "listening")`. It is left alone when it destructures several properties, a default, or a nested pattern.

The rule skips optional calls, positional spreads, transformed inputs and recognized Riocuru combinators. It leaves standalone adapters alone. See [`prefer-curried-method`](prefer-curried-method.md) for captured receivers and [`prefer-all-arguments`](prefer-all-arguments.md) for multiple arguments derived from the same input.

There is no automatic fix. Confirm that captured values are stable when the stage is configured. Moving a read of a mutable binding outside a callback can change the value it observes.
