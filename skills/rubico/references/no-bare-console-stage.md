# Preserve the value when logging (`rubico/no-bare-console-stage`)

Wrap a logging callback in `tap` whenever the next stage needs the current value.

## Formal patterns

**Bad**

```js
pipe([A, (x) => console.log(x), B]);
```

**Good**

```js
pipe([A, tap((x) => console.log(x)), B]);
```

## Why this rule exists

Both `pipe([parseCSV, console.log, validateRows])` and the equivalent logging arrow lose the parsed rows. A bare `console.log` returns `undefined`, so the next stage loses its input. A successful `tap` passes that input through. Adding a log takes one line and leaves both neighboring functions unchanged.

## Real-world example

Suppose a CSV import fails only after you add a log to count the parsed rows.

**Bad**

```js
pipe([
  parseCSV,
  (rows) => console.log("Row count", rows.length),
  validateRows,
]);
```

The log prints the correct count, but `validateRows` receives `undefined`.

**Good**

```js
pipe([
  parseCSV,
  tap((rows) => console.log("Row count", rows.length)),
  validateRows,
]);
```

Set a breakpoint on the log line to inspect `rows[0]` before validation. With `tap`, the validator receives the same array you inspected.
