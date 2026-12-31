# Compute the values of a string in a stage (`riocuru/no-call-in-template`)

Data first: the input goes through the function, then into the string. A call inside the string reads from the inside out.

**Bad**

```js
(name) => `token:${JSON.stringify(name)},`;
```

**Good**

```js
pipe(JSON.stringify, (json) => `token:${json},`);
```

The rule also looks into the strings built with `+`, that [`riocuru/no-string-concat`](no-string-concat.md) reports too.

**Bad**

```js
(name) => "token:" + JSON.stringify(name) + ",";
```

**Good**

```js
pipe(JSON.stringify, (json) => `token:${json},`);
```

When the call is at one end of the string, the last stage is `prepend` or `append`.

**Bad**

```js
(seconds) => `in ${formatDuration(seconds)}`;
```

**Good**

```js
pipe(formatDuration, prepend("in "));
```

## What is not reported

- An input used more than once, `` (name) => `${name}: ${sizeOf(name)}` ``: gather the values with `all` first.
- A call with several arguments, `` `${format(value, options)}` ``.
- A method, `` `${name.trim()}!` `` or `` `${config.toName(name)}!` ``: it can need its object.
- A function defined further down, or the function itself: the stage would read it before it has a value.
