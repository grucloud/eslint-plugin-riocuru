# Pair adjacent items (`riocuru/prefer-pairwise`)

Use `pairwise` directly as a pipeline stage to produce overlapping `[previous, current]` pairs. This avoids slicing the array and looking back into it by index.

**Bad**

```js
pipe(points, slice(1), map((point, index) => [points[index], point]));
```

**Good**

```js
pipe(points, pairwise);
```

## Native arrays

**Bad**

```js
stops.slice(1).map((stop, index) => [stops[index], stop]);
```

**Good**

```js
pipe(stops, pairwise);
```

## Scope

The rule checks that the slice starts at 1 with no end bound, the callback indexes the original array with its second parameter, and the current item comes second. A preceding filter, a reversed pair, or a different array changes the meaning and is left alone.

The recommended configuration reports an error without an autofix. Verify the input is an array. Native `map` skips sparse slots while `pairwise` reads them as `undefined`.

For two separate arrays, see [prefer-zip](prefer-zip.md).
