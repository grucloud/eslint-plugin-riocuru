# Move field selection into the pipeline (`rubico/no-destructure-pipe-wrapper`)

Start the pipeline with a getter when the destructured field only supplies its initial value.

## Formal patterns

**Bad**

```js
({ A }) => pipe(A, [B, C]);
```

**Good**

```js
pipe([get("A"), B, C]);
```

## Why this rule exists

The wrapper introduces a parameter and a second call just to start the pipeline. A leading getter makes the whole transformation reusable. Keep a closure when another stage needs the original binding after the value has changed.

## Real-world example

**Bad**

```js
({ filename }) => pipe(filename, [normalizePath, openFile]);
```

**Good**

```js
pipe([get("filename"), normalizePath, openFile]);
```
