# Convert a value to text with `String` (`riocuru/prefer-string`)

Use the built-in `String` as a stage instead of `callProp("toString")`.

The rule has **no autofix**, as the two differ for a missing value: `String(undefined)` is the text `"undefined"`, while `callProp("toString")` throws.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(f, callProp("toString"))` | `pipe(f, String)` |
| `map(callProp("toString"))` | `map(String)` |

## Read the output of a command

`Buffer.concat` always returns a buffer, so its text cannot be `"undefined"`.

**Bad**

```js
const output = pipe(Buffer.concat, callProp("toString"));
```

**Good**

```js
const output = pipe(Buffer.concat, String);
```

## Check a value that can be missing

Do not rely on `callProp` to throw: its error, `Cannot read properties of undefined`, does not say what is missing. Check the value first.

**Bad**

```js
const taskText = pipe(get("task"), callProp("toString"));
```

**Good**

```js
const taskText = pipe(
  get("task"),
  tap((task) => {
    assert(task, "No task was uploaded");
  }),
  String,
);
```

Use `assert.notEqual(value, undefined)` instead when `0` or `""` is a valid value.

## Scope and exceptions

- Calls with an argument are not reported: `String` has no equivalent of `callProp("toString", "hex")` or `callProp("toString", 16)`.
- riocuru has no `toString` helper on purpose. JavaScript has a global `toString`, so a forgotten import would return `"[object Undefined]"` instead of failing.
