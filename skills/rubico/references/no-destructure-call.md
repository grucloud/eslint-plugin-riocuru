# Select a field before calling its consumer (`rubico/no-destructure-call`)

Use `get` to select the input and pass the consumer directly as the next stage.

## Formal patterns

**Bad**

```js
({ A }) => B(A);
```

**Good**

```js
pipe([get("A"), B]);
```

## Why this rule exists

Destructuring binds a field only to repeat its name in the call. A getter states the path once and leaves the consumer independent of the record shape. Check missing fields because `get` can return `undefined` where nested property access would throw.

## Real-world examples

**Bad**

```js
({ email }) => normalizeEmail(email);
```

**Good**

```js
pipe([get("email"), normalizeEmail]);
```

**Bad**

```js
({ request }) => parseURL(request.url);
```

**Good**

```js
pipe([get("request.url"), parseURL]);
```
