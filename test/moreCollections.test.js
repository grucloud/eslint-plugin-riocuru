import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester();
const example = (code) => ({ code, output: null, errors: [{ messageId: "prefer" }] });

tester.run("prefer-compact", plugin.rules["prefer-compact"], {
  valid: [
    "xs.filter(Boolean, context)", "xs?.filter(Boolean)", "xs.filter(Boolean).length",
    "const Boolean = test; filter(Boolean)", "filter(isNotEmpty)",
    "import {filter} from 'other'; filter(Boolean)",
    "pipe(xs, map(fn), filter(Boolean))", "xs.map(fn).filter(Boolean)",
  ],
  invalid: [
    example("filter(Boolean)"), example("items.filter(Boolean)"),
    example("import {filter as keep} from 'riocuru'; pipe(xs, keep(Boolean))"),
  ],
});

tester.run("prefer-difference", plugin.rules["prefer-difference"], {
  valid: ["filter(isIn(xs))", "filterOut(isIn(xs, value))", "filterOut(isIn(...args))", "filterOut(x => isIn(x))"],
  invalid: [example("filterOut(isIn(removed))"), example("pipe(xs, filterOut(isIn([1, 2])))")],
});

tester.run("prefer-intersection", plugin.rules["prefer-intersection"], {
  valid: ["filterOut(isIn(xs))", "filter(isIn)", "xs.filter(isIn(ok))", "const isIn = other; filter(isIn(xs))"],
  invalid: [example("filter(isIn(allowed))"), example("import * as r from 'riocuru'; r.filter(r.isIn(keys))")],
});

tester.run("prefer-none", plugin.rules["prefer-none"], {
  valid: ["not(some)", "not(some(test), other)", "not(some?.(test))", "not(obj.some(test))", "not(some(...args))"],
  invalid: [example("not(some(failed))"), example("import {some as any} from 'riocuru'; not(any(ok))")],
});

tester.run("prefer-excludes", plugin.rules["prefer-excludes"], {
  valid: ["not(includes)", "not(includes(item, from))", "not(xs.includes(item))", "not?.(includes(item))"],
  invalid: [example("not(includes(' '))"), example("not(includes(null))")],
});

tester.run("prefer-is-not-empty", plugin.rules["prefer-is-not-empty"], {
  valid: ["not(isEmpty(value))", "not(obj.isEmpty)", "not => not(isEmpty)", "import {isEmpty} from 'other'; not(isEmpty)"],
  invalid: [example("not(isEmpty)"), example("import {isEmpty as empty} from 'riocuru'; not(empty)")],
});

tester.run("prefer-sum-by", plugin.rules["prefer-sum-by"], {
  valid: [
    "pipe(map(price), max)", "pipe(map(fn), filter(ok), sum)", "pipe(map(async n => n), sum)",
    "const fn = async x => x; pipe(map(fn), sum)", "pipe(map(fn), sum())", "const sum = fn; pipe(pluck('n'), sum)",
    "pipe(pluck('n', 0), sum)", "other.pipe(map(fn), sum)",
  ],
  invalid: [
    example("pipe(orders, pluck('cents'), sum)"), example("pipe(map(price), sum)"),
    example("import {sum as total} from 'riocuru'; pipe(map(fn), total)"),
  ],
});

tester.run("prefer-clamp", plugin.rules["prefer-clamp"], {
  valid: [
    "Math.max(a,b)", "Math.min(a, Math.min(b,c))", "Math.max(a,Math.min(b,c,d))",
    "Math.min(upper, Math.max(...xs))", "Math => Math.min(hi, Math.max(lo, x))",
    "other.max(lo,Math.min(hi,x))", "Math.max(lo,Math.min(hi,x)-start)",
  ],
  invalid: [
    example("Math.min(Math.max(0, delay), limit)"),
    example("Math.max(low, Math.min(high, value))"),
  ],
});

tester.run("prefer-chunk", plugin.rules["prefer-chunk"], {
  valid: [
    "Array.from({length: n}, (_, i) => i)",
    "Array.from({length:Math.ceil(xs.length / n)}, (_, i) => ys.slice(i*n,(i+1)*n))",
    "Array.from({length:Math.ceil(xs.length / n)}, (_, i) => xs.slice(i*n,(i+1)*m))",
    "Array.from({length:Math.ceil(xs.length / n)}, (_, i) => xs.slice(i*n,(i+2)*n))",
    "Array.from({length:Math.floor(xs.length / n)}, (_, i) => xs.slice(i*n,(i+1)*n))",
    "Array.from({length:Math.ceil(xs.length / n)}, (xs, i) => xs.slice(i*n,(i+1)*n))",
    "Array.from({length:Math.ceil(xs.length / n)}, (n, i) => xs.slice(i*n,(i+1)*n))",
    "Array => Array.from({length:Math.ceil(xs.length / n)}, (_, i) => xs.slice(i*n,(i+1)*n))",
  ],
  invalid: [
    example("Array.from({ length: Math.ceil(changes.length / BATCH_SIZE) }, (_, index) => changes.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE))"),
    example("Array.from({length: Math.ceil(xs.length / 2)}, (_, i) => xs.slice(i * 2, (i + 1) * 2))"),
  ],
});
