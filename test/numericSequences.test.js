import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester();
const example = (code) => ({ code, output: null, errors: [{ messageId: "prefer" }] });

const compared = (stage) => (code) => ({ code, output: null, errors: [{ messageId: "compare", data: { stage } }] });

tester.run("prefer-count", plugin.rules["prefer-count"], {
  valid: [
    "pipe(xs, filter(test), map(fn), size)",
    "pipe(xs, filter(test), size())",
    "pipe(xs, filter(test), obj.size)",
    "pipe(xs, filter(test, other), size)",
    "const size = custom; pipe(xs, filter(test), size)",
    "import {filter} from 'other'; pipe(xs, filter(test), size)",
    "xs?.filter(test).length",
    "xs.filter(test, receiver).length",
    "xs.filter(test).lengths",
    // prefer-is-empty reports these
    "xs.filter(test).length > 0",
    "0 === xs.filter(test).length",
    "!xs.filter(test).length",
    "!!xs.filter(test).length",
    "pipe(filter(test), size, eq(0))",
    "pipe(filter(test), size, Boolean)",
    "pipe(filter(test), gt(size, 0))",
    // filter runs an async predicate on all the items together
    "pipe(xs, filter(async (x) => check(x)), size)",
    "const test = async (x) => check(x); pipe(xs, filter(test), size)",
    "async function test(x) { return check(x); } pipe(xs, filter(test), eq(size, 1))",
    "xs.filter(async (x) => check(x)).length",
    "pipe(filter(test), map(fn), eq(size, 1))",
    "pipe(filter(test), eq(total, 1))",
    // The other operand reads the filtered items
    "pipe(filter(test), eq(size, get('max')))",
    "pipe(filter(test), lt((xs) => xs[0].max, size))",
    "pipe(filter(test), eq(1))",
    "pipe(filter(test), all(size, 1))",
  ],
  invalid: [
    example("pipe(items, filter(isPaid), size)"),
    example("pipe(filter(isPaid), size)"),
    example("import {filter as keep,size as length} from 'riocuru'; pipe(keep(ok), length)"),
    example("items.filter(isPaid).length"),
    example("items.filter(isPaid).length > 1"),
    example("items.filter(isPaid).length === limit"),
    example("-items.filter(isPaid).length"),
    example("pipe(filter(isPaid), size, eq(1))"),
    example("const isPaid = (x) => x.paid; pipe(filter(isPaid), size)"),
    compared("count(isPaid), eq(1)")("pipe(filter(isPaid), eq(size, 1))"),
    compared("count(isPaid), eq(limit)")("pipe(filter(isPaid), eq(limit, size))"),
    compared('gt(count(get("paid")), limit)')('pipe(orders, filter(get("paid")), gt(size, limit))'),
    compared("lt(1, count(isPaid))")("pipe([filter(isPaid), lt(1, size)])"),
  ],
});

tester.run("prefer-min-max", plugin.rules["prefer-min-max"], {
  valid: ["Math.min(a,b)", "Math.max(0,...xs)", "Math.abs(...xs)", "other.max(...xs)",
    "Math?.min(...xs)", "Math[max](...xs)", "Math => Math.max(...xs)"],
  invalid: [
    {code:"Math.max(...xs)",output:null,errors:[{messageId:"prefer",data:{name:"max"}}]},
    {code:"Math.min(...ys)",output:null,errors:[{messageId:"prefer",data:{name:"min"}}]},
  ],
});

tester.run("prefer-range", plugin.rules["prefer-range"], {
  valid: [
    "Array => Array.from({length}, (_, i) => i)",
    "Array.from({length}, (_, i) => i+1)",
    "Array.from({length}, (value, i) => value)",
    "Array.from({length, other}, (_, i) => i)",
    "Array.from({[length]: n}, (_, i) => i)",
    "Array.from(items, (_, i) => i)",
    "Array.from({length}, async (_, i) => i)",
    "Array.from({length}, ({x}, i) => i)",
  ],
  invalid: [example("Array.from({length}, (_, i) => i)"), example("Array.from({length: n}, (value, index) => index)")],
});

tester.run("prefer-lines", plugin.rules["prefer-lines"], {
  valid: [
    "split('\\n')", "split(/\\n/)", "text.split(/\\r?\\n/, 3)",
    "split(/\\r?\\n/g)", "text?.split(/\\r?\\n/)",
    "import {split} from 'other'; split(/\\r?\\n/)",
  ],
  invalid: [
    example("split(/\\r?\\n/)"),
    example("text.split(/\\r?\\n/)"),
    example("import { split as separate } from 'riocuru'; separate(/\\r?\\n/)"),
  ],
});
