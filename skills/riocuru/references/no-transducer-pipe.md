# Chain transducers with compose (`riocuru/no-transducer-pipe`)

A transducer, such as `Transducer.map(f)`, does not change the items: it takes a reducer, the function that adds an item to the result, and returns another one. `compose(f, g)(step)` is `f(g(step))`: the reducer of `f` is the outer one, so `f` sees each item first. With transducers, `compose` reads in the order the items flow, and `pipe` in the reverse order.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(Transducer.map(f), Transducer.filter(p))` | `compose(Transducer.map(f), Transducer.filter(p))` |
| `transform(pipe(Transducer.filter(p), Transducer.map(f)), [])` | `transform(compose(Transducer.filter(p), Transducer.map(f)), [])` |

## Why this rule exists

`pipe` of transducers runs the last one first. The result is sometimes the expected one by chance, which hides the mistake:

```js
const inc = (n) => n + 1;

transform(compose(Transducer.map(inc), Transducer.filter(isOdd)), [])([1, 2, 3, 4, 5]);
// [3, 5]: inc, then keep the odd numbers

transform(pipe(Transducer.map(inc), Transducer.filter(isOdd)), [])([1, 2, 3, 4, 5]);
// [2, 4, 6]: keeps the odd numbers, then inc
```

`pipe(Transducer.filter(isOdd), Transducer.map(square))` gives `[1, 9, 25]` like `compose` does, only because the square of an odd number is odd.

The rule does not fix the code: replacing `pipe` with `compose` changes which transducer runs first, so check the order by hand.

## Square the odd numbers into a set

**Bad**

```js
const squaredOdds = transform(pipe(Transducer.filter(isOdd), Transducer.map(square)), new Set());
```

**Good**

```js
const squaredOdds = transform(compose(Transducer.filter(isOdd), Transducer.map(square)), new Set());
```

## Limits

The rule reports a `pipe` with at least one `Transducer` stage, from riocuru, under any import name or through the riocuru namespace. A transducer stored in a variable, `pipe(oddsOnly, squares)`, is not recognized.
