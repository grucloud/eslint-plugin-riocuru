# Call a method on the current value (`riocuru/no-method-wrapper`)

Configure `callProp` with the method name and any fixed arguments.

## Formal patterns

**Bad**

```js
(x) => x.A(B);
(x) => compare(x.A(B), value);
(x) => compare(value, x.A(B));
```

**Good**

```js
callProp("A", B);
compare(callProp("A", B), value);
compare(value, callProp("A", B));
```

Here `compare` stands for riocuru’s `eq`, `gt`, `gte`, `lt` or `lte`. The method arguments and the comparison value must be independent of `x`.

## Why this rule exists

The arrow in `x => x.slice(1)` exists only to name the receiver. `callProp("slice", 1)` keeps the receiver implicit and calls its method with the correct `this`. Use a [separate stage to resolve computed arguments](no-computed-callprop-argument.md) before configuring the method.

## Real-world examples

**Bad**

```js
(x) => x.slice(1);
```

**Good**

```js
callProp("slice", 1);
```

## Comparisons

A riocuru comparison can call one function with the current input. Passing the method as that function removes the forwarding arrow and keeps the comparison visible in the pipeline.

### Route an AWS Query request by version

**Bad**

```js
const isSts = (params) => eq(params.get("Version"), "2011-06-15");
```

**Good**

```js
const isSts = eq(callProp("get", "Version"), "2011-06-15");
```

`params` is a `URLSearchParams` instance. Its `.get()` method reads a query parameter. riocuru’s `get("Version")` would look for a JavaScript property on the instance.

### Keep the comparison direction

**Bad**

```js
const exceedsLimit = (queue) => lt(100, queue.pendingCount());
```

**Good**

```js
const exceedsLimit = lt(100, callProp("pendingCount"));
```

The predicate is true when the queue has more than 100 pending items. Moving the method to the left of `lt` reverses the test.

### When to keep the arrow

The rule recognizes literals, signed numbers, template strings without interpolation and local `const` bindings initialized with those values. It skips unknown bindings because they may hold functions. It also skips async arrows and method arguments that depend on the receiver.

The rule skips `params => eq(params.get("from"), params.get("to"))`, where both values come from the same input. `eq(callProp("get", "from"), callProp("get", "to"))` is equivalent from riocuru 0.10.0: both functions receive the input.

## When the argument flows through the pipeline

If the response is already available and the pipeline produces the body, capture the response in a [curried helper](prefer-curried-method.md). This keeps the method bound to the response and removes a nested pipeline.

**Bad**

```js
pipe(body, JSON.stringify, (value) => pipe(res, callProp("end", value)));
```

**Good**

```js
const end = (res) => (value) => res.end(value);

pipe(body, JSON.stringify, end(res));
```

Here `callProp("end")` would try to call `end` on the serialized string. It is appropriate when the previous stage returns the response, as in `pipe(res, callProp("writeHead", 204), callProp("end"))`.
