import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import { map, pipe } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "no-obj-of-assign";

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "pipe(all({ resource: identity, groupType }), save)",
    "pipe(objOf('resource'), save)",
    "pipe(objOf('resource'), tap(log), assign({ groupType }))",
    "pipe(objOf(...keys), assign({ groupType }))",
    "pipe(objOf('resource'), assign({}))",
    "pipe(objOf('resource'), assign({ ...extra }))",
    "pipe(objOf('resource'), assign(fields))",
    "import { objOf } from 'other'; pipe(objOf('resource'), assign({ groupType }))",
    "import { assign } from 'other'; pipe(objOf('resource'), assign({ groupType }))",
  ],
  invalid: pipe([
    "pipe(objOf('resource'), assign({ groupType }), save)",
    "pipe(data, objOf('resource'), assign({ groupType: spec.groupType }))",
    "pipe([objOf('results'), assign({ error: pipe(get('results'), some(get('error'))) })])",
    "pipe(objOf(key), assign({ groupType }))",
  ], map((code) => ({ code, errors: [{ messageId: "noObjOfAssign" }], output: null }))),
});
