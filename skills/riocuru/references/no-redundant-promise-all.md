# Remove redundant Promise.all after map (`riocuru/no-redundant-promise-all`)

Riocuru resolves promises returned by the mapper before passing the collection
to the next pipeline stage. This applies to `map`, `map.series` and `map.pool`.

## Formal patterns

**Bad**

```js
pipe(items, map(load), results => Promise.all(results), consume);
```

**Good**

```js
pipe(items, map(load), consume);
```

## Real-world example

**Bad**

```js
pipe(services, map(saveComparisons), files => Promise.all(files), check);
```

**Good**

```js
pipe(services, map(saveComparisons), check);
```

`check` receives the file paths once all writes finish. A rejected write
rejects the pipeline before `check` runs.

## Scope

The rule checks adjacent stages in a Riocuru `pipe`. It reports a single-parameter
arrow that only returns `Promise.all` of that parameter. It also reports a bare
`Promise.all` stage, which loses its required constructor receiver.

Native array mapping can produce an array of promises, so
`Promise.all(services.map(saveComparisons))` remains valid. An intervening stage
can also create new promises. The rule leaves those cases alone.

There is no automatic fix. For a synchronous mapper, removing `Promise.all`
can make the pipeline synchronous. For a Set or Map, check whether the next
stage needs an explicit conversion to an array.
