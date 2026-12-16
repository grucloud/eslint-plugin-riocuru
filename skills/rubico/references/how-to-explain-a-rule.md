# How to explain a rule

Always provide a formal **Bad** and **Good** pair, explain why the rule applies, and show the same change using the caller’s domain. When adding a rule, link its own `references/<rule-name>.md` in the [rule index](../SKILL.md#rule-quick-reference). Document any assumptions that affect the result.

Three practical **Bad** and **Good** pairs are a guideline. One is enough for a simple rule. Add more when each illustrates a distinct behavior, exception, or failure mode. Skip examples that only change names or literals. Include a rule-specific `tap` or breakpoint example only when it explains the rule or shows why the inspection point matters, such as observing one item versus a whole batch.

Read each pair as alternatives in the same scope. In formal patterns, letters stand for inputs, functions, keys, or fixed arguments according to their position.

**Bad**

```js
const h = (x) => g(f(x));
```

**Good**

```js
const h = pipe([f, g]);
```

The shorter definition removes a forwarding function. Each stage also gives the debugger a place to inspect a value before the next operation runs.

**Bad**

```js
const invoiceTotal = (text) => totalLines(parseInvoice(text));
```

**Good**

```js
const invoiceTotal = pipe([parseInvoice, totalLines]);
```

To diagnose a wrong total, temporarily insert a `tap` at any stage boundary, including before the first transformation or after the last one.

```js
const invoiceTotal = pipe([
  parseInvoice,
  tap((invoice) => console.log("Line count", invoice.lines.length)),
  totalLines,
]);
```

Set a breakpoint on the `console.log` line and inspect `invoice` before stepping into `totalLines`. Move the tap upstream if the count is already wrong. For a per-item breakpoint, place it inside the pipeline passed to `map`. A successful tap passes the original value on. Remove temporary logging after diagnosis.
