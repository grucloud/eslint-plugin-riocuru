# Start from the input (`rubico/no-data-last-combinator`)

Pass available data to `pipe` and list the configured operations in execution order.

## Formal patterns

**Bad**

```js
filter(f)(x);
```

**Good**

```js
pipe(x, [filter(f)]);
```

## Why this rule exists

ESLint flags `filter(f)(x)`. The companion rule [no-eager-combinator](no-eager-combinator.md) flags `filter(x, f)`. Only `pipe` receives the input, even when there is just one stage. For a reusable stage without input, both `filter(f)` and `pipe([filter(f)])` are valid.

For example, start with `pipe(tickets, [filter(isOpen)])`. To investigate missing tickets, insert a `tap` before the filter and set a breakpoint on the log line. Move it after the filter to inspect the remaining tickets.

```js
pipe(tickets, [
  tap((items) => console.log("Ticket count", items.length)),
  filter(isOpen),
]);
```

Use `pipe([source, consume])()` when the source takes no input.

The same rule covers extension helpers and member calls such as `filterOut(f)(xs)`, `map.series(f)(xs)` and `tap.if(test, log)(x)`.

## Real-world examples

**Bad**

```js
map(renderCard)(products);
```

**Good**

```js
pipe(products, [map(renderCard)]);
```

**Bad**

```js
pipe([decode, validate])(packet);
```

**Good**

```js
pipe(packet, [decode, validate]);
```
