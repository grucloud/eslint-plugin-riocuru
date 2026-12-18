# Reserve eager data for pipe (`riocuru/no-eager-combinator`)

Pass the input to `pipe`, even when there is only one operation. Give the combinator its configuration and let the pipeline supply the data.

## Formal patterns

**Bad**

```js
map(xs, f);
```

**Good**

```js
pipe(xs, map(f));
```

## Why this rule exists

A one-stage pipeline already has a place to inspect the raw input or the result. To debug rendering, insert a log before `map` and set a breakpoint on the log line. The mapper stays unchanged.

```js
pipe(products,
  tap((items) => console.log("Product count", items.length)),
  map(renderCard),
);
```

To reuse a pipeline, configure its stages without data and name it. One configured combinator, such as `map(renderCard)`, is already a stage. Calling `map(f)(xs)` is a separate [data-last violation](no-data-last-combinator.md).

```js
const renderCards = pipe(filter(get("inStock")), map(renderCard));

pipe(products, renderCards);
pipe(searchResults, renderCards);
```

## Real-world examples

### Select a property

**Bad**

```js
get(request, "user.id");
```

**Good**

```js
pipe(request, get("user.id"));
```

### Limit concurrent requests

**Bad**

```js
map.pool(urls, 4, fetchPage);
```

**Good**

```js
pipe(urls, map.pool(4, fetchPage));
```

### Recover from a parsing error

**Bad**

```js
tryCatch(text, JSON.parse, useDefaults);
```

**Good**

```js
pipe(text, tryCatch(JSON.parse, useDefaults));
```

## Recognize configuration arguments

A second argument can be configuration. For example, `get("port", 80)` supplies a default, `reduce(sum, 0)` supplies a seed, and `callProp("slice", 1, 3)` supplies method arguments. Two variable names alone may leave the overload ambiguous. Check the intended input when reviewing calls such as `get(record, path)`.

### Configure multiple paths with `omit`

**Bad**

```js
omit(property, "id", "createdAt");
```

**Good**

```js
pipe(property, omit("id", "createdAt"));
```

Rubico 2.24.0 treats a string first argument as the first path. Both `omit("id", "createdAt")` and `omit(["id", "createdAt"])` define reusable stages. The rule recognizes string literals, template literals and simple `const` bindings initialized with either. If the first key is only known at runtime, use `omit([firstKey, secondKey])` to make the configuration unambiguous.

Only `pipe` takes data: `switchCase(p, f, g)` with its cases and `tryCatch(attempt, recover, finalize)` with its cleanup are configured stages, not eager calls.
