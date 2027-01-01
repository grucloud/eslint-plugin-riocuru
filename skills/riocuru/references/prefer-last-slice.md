# Select or remove a suffix (`riocuru/prefer-last-slice`)

Use a positive count to express how many items to keep or remove at the end of an array, string or typed array.

## Keep the last items

**Bad**

```js
pipe(events, slice(-3));
```

**Good**

```js
pipe(events, takeLast(3));
```

## Drop the last items

**Bad**

```js
pipe(folders, slice(0, -1));
```

**Good**

```js
pipe(folders, dropLast(1));
```

## Scope

The same patterns apply to native `.slice(-3)` and `.slice(0, -1)`. The rule requires a negative literal whose magnitude is a positive safe integer. It ignores dynamic counts, fractional offsets and negative zero. For example, `slice(-0)` keeps the whole sequence while `takeLast(0)` returns an empty sequence.

Recommended severity is error. No autofix is provided.
