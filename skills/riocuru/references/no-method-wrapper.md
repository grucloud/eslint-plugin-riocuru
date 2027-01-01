# Call a method on the current value (`riocuru/no-method-wrapper`)

Use the matching Riocuru helper when the pipeline supplies the receiver.
The diagnostic shows the configured stage, including its fixed arguments.

[prefer-lines](prefer-lines.md) handles LF and CRLF splitting so the same expression gets one recommendation.

**Bad**

```js
pipe(rows, xs => xs.slice(1));
```

**Good**

```js
pipe(rows, slice(1));
```

## Finding a position

Use `indexOf(item)` for the first match or `indexOf(item, fromIndex)` to start at a specific position. The helper returns `-1` when there is no match. Calls without a search item, with spreads or with extra arguments stay on `callProp`.

**Bad**

```js
pipe(filePath, path => path.indexOf("/", 4));
```

**Good**

```js
pipe(filePath, indexOf("/", 4));
```

## Choosing the stage

| Wrapper | Stage |
| --- | --- |
| `text => text.trim()` | `trim` |
| `xs => xs.slice(0, end)` | `slice(0, end)` |
| `xs => xs.findLast(active)` | `findLast(active)` |
| `xs => xs.findLastIndex(active)` | `findLastIndex(active)` |
| `text => text.split(":", 2)` | `split(":", 2)` |
| `xs => xs.includes(id)` | `includes(id)` |
| `xs => xs.includes(id, start)` | `callProp("includes", id, start)` |
| `reader => reader.cancel()` | `callProp("cancel")` |

The [helper list](no-callprop-method.md#covered-helpers) is shared with
`no-callprop-method`. This rule also recognizes `includes(item)` with a single
argument. Use unary stages directly and configure curried stages
with the original arguments. For other methods, spreads or extra arguments,
`callProp` preserves the receiver and forwards the arguments.
[`prefer-first-last`](prefer-first-last.md) handles `.at(0)` and `.at(-1)`.

Keep arguments independent of the receiver. Use a [separate stage to resolve
computed arguments](no-computed-callprop-argument.md) before configuring the method.

## Sorting a copy

**Bad**

```js
pipe(names, items => items.sort());
```

**Good**

```js
pipe(names, sort());
```

`items => items.toSorted()` is `sort()` too. Use `sort(compare)` for a fixed comparator. The Riocuru stage returns a sorted
copy. The rule leaves the decision to you because the original method mutates
its receiver.

## Comparisons

A riocuru comparison can call one function with the current input. Passing the method as that function removes the forwarding arrow and keeps the comparison visible in the pipeline.

### Compare a method result with a fixed value

**Bad**

```js
const isReady = text => eq(text.trim(), "ready");
```

**Good**

```js
const isReady = eq(trim, "ready");
```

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

Fixed negative slice bounds and simple additions starting at zero are handled by [prefer-last-slice](prefer-last-slice.md) and [prefer-sum](prefer-sum.md).

## Search backwards

Use `lastIndexOf(item)` or `lastIndexOf(item, fromIndex)` to search from an inclusive position.

**Bad**

```js
pipe(path, text => text.lastIndexOf("/"));
```

**Good**

```js
pipe(path, lastIndexOf("/"));
```
