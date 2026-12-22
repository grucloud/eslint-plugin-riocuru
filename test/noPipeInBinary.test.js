import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import { map, pipe } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "no-pipe-in-binary";

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "acc.providers + providerDelta",
    "pipe(x, f, g)",
    "pipe(get('a'), b) + 1",
    "import { pipe } from 'other'; acc.providers + pipe(x, f)",
  ],
  invalid: pipe([
    "acc.providers + pipe(resourceCount, gt(identity, 0), Number)",
    "pipe(x, f) + 1",
    "1 + pipe([a, b], some(Boolean), Number)",
  ], map((code) => ({ code, errors: [{ messageId: "noPipeInBinary" }], output: null }))),
});
