# Return the result itself (`riocuru/no-copy-spread`)

An object that only spreads the result of a call has the same fields as this result. Use the result.

## Formal patterns

| Bad | Good |
| --- | --- |
| `(a) => ({ ...f(a) })` | `f` |
| `{ b: { ...f(a) } }` | `{ b: f(a) }` |

## Why this rule exists

The spread calls each getter once and stores its value. The copy then keeps the first value for ever.

```js
const createProvider = () => {
  const session = { lives: "old" };
  return {
    get lives() { return session.lives; },
    setLives: (lives) => { session.lives = lives; },
  };
};

const copy = { ...createProvider() };
copy.setLives("new");
copy.lives; // "old"
```

## A provider built from another one

**Bad**

```js
pipe(options, (state) => ({ ...CoreProvider({ ...state, type: "azure" }) }));
```

**Good**

```js
pipe(options, assign({ type: "azure" }), CoreProvider);
```

## Scope

The rule reports an object whose only property spreads a call to a named function, awaited or not.

It leaves alone:

- a spread with other fields, such as `{ ...create(a), name }`. It freezes the getters too: when the result has some, define the new fields on the result or copy its property descriptors;
- a method call such as `cache.get(key)`, and a riocuru combinator such as `get(state, "config")`. They may return a shared object, which a copy protects from a later write;
- `{ ...new Provider() }`, which makes a plain object from an instance.
