import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester();
const backwards = (code) => ({code,output:null,errors:[{messageId:"last",data:{predicate:"active"}}]});

tester.run("prefer-find backwards", plugin.rules["prefer-find"], {
  valid: [
    "pipe(users, filter(active), other, last)",
    "pipe(users, filter(...args), last)",
    "pipe(users, filter(active), last())",
    "const f = last => pipe(users, filter(active), last)",
    "import {last} from 'other'; pipe(users, filter(active), last)",
    "users.filter(active, context).at(-1)",
    "users.filter(active).at(-2)",
    "users.filter(active)[-1]",
    "users?.filter(active).at(-1)",
    'callProp("findLast", active, context)',
    'callProp("findLast", ...args)',
    'import {callProp} from "other"; callProp("findLast", active)',
  ],
  invalid: [
    backwards("pipe(users, filter(active), last)"),
    backwards("pipe([filter(active), last])"),
    backwards("import {filter as keep, last as end} from 'riocuru'; pipe(users, keep(active), end)"),
    backwards("users.filter(active).at(-1)"),
    backwards('callProp("findLast", active)'),
    { code: "pipe(filter(isValid), last)", output: null, errors: [{ message: /findLast\(isValid\).*right to left.*stops/ }] },
  ],
});

tester.run("prefer-find-index backwards", plugin.rules["prefer-find-index"], {
  valid: [
    'callProp("findLastIndex")',
    'callProp("findLastIndex", active, ctx)',
    'callProp("findLastIndex", ...args)',
    'const f = callProp => callProp("findLastIndex", active)',
    'import {callProp} from "other"; callProp("findLastIndex", active)',
  ],
  invalid: [
    backwards('callProp("findLastIndex", active)'),
    backwards('import {callProp as invoke} from "riocuru"; invoke("findLastIndex", active)'),
  ],
});

tester.run("no-method-wrapper backwards", plugin.rules["no-method-wrapper"], {
  valid: ["xs => xs.findLast(xs.test)", "xs => xs.findLastIndex(xs.test)"],
  invalid: [
    { code:"xs => xs.findLast(active)", output:null, errors:[{message:/Use findLast\(active\)/}] },
    { code:"xs => xs.findLastIndex(active)", output:null, errors:[{message:/Use findLastIndex\(active\)/}] },
    { code:"xs => xs.findLast(active, ctx)", output:null, errors:[{message:/Use callProp/}] },
  ],
});

tester.run("no-method-chain backwards", plugin.rules["no-method-chain"], {
  valid: ["xs.findLast(active)", "items().findLastIndex(active, ctx)", "items().findLast()"],
  invalid: [
    { code:"items().findLast(active)",output:null,errors:[{messageId:"collection",data:{method:"findLast"}}] },
    { code:"items().findLastIndex(active)",output:null,errors:[{messageId:"collection",data:{method:"findLastIndex"}}] },
  ],
});
