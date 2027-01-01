# Split text into lines (`riocuru/prefer-lines`)

**Bad**

```js
pipe(log, split(/\r?\n/));
```

**Good**

```js
pipe(log, lines);
```

## Scope

Matches the exact `/\r?\n/` separator in Riocuru `split` or a native split call. A literal `"\n"` has different CRLF behavior. Limits, flags and other separators are left alone. `lines` needs Riocuru 0.28.0.

Recommended severity is error. No autofix is provided.
