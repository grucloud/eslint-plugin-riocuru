# Pair two arrays by index (`riocuru/prefer-zip`)

Use `zip(left)` to supply the first item of every pair. The piped array supplies the second item.

**Bad**

```js
pipe(columns, map((column, index) => [column, values[index]]));
```

**Good**

```js
pipe(values, zip(columns));
```

## Native arrays

**Bad**

```js
names.map((name, index) => [name, scores[index]]);
```

**Good**

```js
pipe(scores, zip(names));
```

## Check the lengths first

The recommended configuration reports a warning without an autofix. With three names and two scores, `zip` returns two pairs. The original map keeps a third pair with an undefined score. Keep the map if every name must appear. Native `map` also skips sparse slots while `zip` reads them as `undefined`.

The rule recognizes a synchronous two-parameter arrow returning exactly `[item, other[index]]`. It checks the parameter bindings, requires a separate array identifier and leaves computed offsets, fallback values and intermediate filters alone.

For consecutive items of one array, see [prefer-pairwise](prefer-pairwise.md).
