import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { all, assign, callProp, get, map, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

const expectEqual = (expected) => (actual) => assert.deepEqual(actual, expected);

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });

const projection = ({ code, getters, addition }) => ({
  code,
  errors: [{ messageId: "useAll", data: { getters, addition } }],
});

tester.run("no-manual-pick with one additional field", plugin.rules["no-manual-pick"], {
  valid: [
    'all({ ReceiptHandle: get("ReceiptHandle"), QueueUrl })',
    'all({ A: get("A"), B: 1 })',
    'pipe(pick(["id"]), set("id", value))',
    'pipe(pick(["id"]), set("a.b", value))',
    'pipe(pick(["a.b"]), set("id", value))',
    'pipe(pick(["a", "a"]), set("id", value))',
    'pipe(pick([]), set("id", value))',
    'pipe(pick([key]), set("id", value))',
    'pipe(pick(["id"]), set(key, value))',
    'pipe(pick(["id"]), set("flag", row => row.id))',
    'pipe(pick(["id"]), set("flag", get("id")))',
    'pipe(pick(["id"]), tap(log), set("flag", true))',
    'pipe(pick(["id"]), set("flag", true, other))',
    'pipe(pick(["id"]), done)',
    'pipe(pick(["id"]))',
    'import {pick} from "other"; pipe(pick(["id"]), set("active", true))',
    'function f(set) { return pipe(pick(["id"]), set("active", true)) }',
    'other(pick(["id"]), set("active", true))',
    "({id}) => ({id, copy: id})",
    "({id: value}) => ({id: value, copy: value})",
    "({id}) => ({name: id, active: true})",
    "({id, other}) => ({id, active: true})",
    "({id = 0}) => ({id, active: true})",
    "({id, ...rest}) => ({id, active: true})",
    "({id}) => ({id, active: true, count: 1})",
    "({id}) => ({id, [key]: 1})",
    "({id}) => ({id, id: 1})",
    "({id}) => ({id, next: makeId()})",
    "({id}) => ({id, pattern: /abc/})",
    "({id}) => ({id, run: () => 42})",
    "const run = () => 42; ({id}) => ({id, run})",
    "({id}) => ({id, ...more})",
    "async ({id}) => ({id, active: true})",
    "async ({id}) => ({id})",
    "(x, index) => ({id: x.id, index})",
    "x => ({id: x.id, original: x})",
    "x => ({id: x.id, name: x.other})",
    'x => ({id: x.id, "a.b": 1})',
    'x => ({id: x.id, "__proto__": other})',
    "x => ({id: x.id, get status() {return 1}})",
    "x => ({id: y.id, active: true})",
    "x => ({a: 1, b: 2})",
  ],
  invalid: [
    projection({ code: "({ ReceiptHandle }) => ({ QueueUrl, ReceiptHandle })", getters: 'ReceiptHandle: get("ReceiptHandle")', addition: "QueueUrl" }),
    projection({ code: "(next) => ({QueueUrl, ReceiptHandle: next.ReceiptHandle})", getters: 'ReceiptHandle: get("ReceiptHandle")', addition: "QueueUrl" }),
    projection({ code: "({ a }) => ({ a, extra: 1 });", getters: 'a: get("a")', addition: "extra: 1" }),
    projection({ code: "(x) => ({ A: x.A, B: 1 });", getters: 'A: get("A")', addition: "B: 1" }),
    projection({ code: "({id: i, title}) => ({title, id: i, active: true})", getters: 'title: get("title"), id: get("id")', addition: "active: true" }),
    projection({ code: 'row => ({id: row.id, "x-team": team})', getters: 'id: get("id")', addition: '"x-team": team' }),
    projection({ code: "({id}) => ({id, status: 'new'})", getters: 'id: get("id")', addition: "status: 'new'" }),
    projection({ code: 'pipe(pick(["ReceiptHandle"]), set("QueueUrl", QueueUrl))', getters: 'ReceiptHandle: get("ReceiptHandle")', addition: "QueueUrl" }),
    projection({ code: 'pipe(data, [pick(["a", "b"]), set("group", team), send])', getters: 'a: get("a"), b: get("b")', addition: "group: team" }),
    projection({ code: 'import {pipe as flow, pick as keep, set as put} from "riocuru"; flow(keep(["id"]), put("active", true))', getters: 'id: get("id")', addition: "active: true" }),
    projection({ code: 'riocuru.pipe(row, riocuru.pick(["order-id"]), riocuru.set("type", "new"))', getters: '"order-id": get("order-id")', addition: 'type: "new"' }),
  ],
});

const spread = (code) => ({ code, errors: [{ messageId: "spreadInput" }] });

tester.run("no-manual-spread-assign with whole input", plugin.rules["no-manual-spread-assign"], {
  valid: [
    'assign({ MessageBody: "hello" })',
    'x => ({...x})',
    'x => ({...other, a: 1})',
    'x => ({a: 1, ...x})',
    'x => ({...x, ...other, a: 1})',
    'x => ({...x, a: 1, ...other})',
    'x => ({...x, [key]: 1})',
    'x => ({...x, a: f(), a: g()})',
    'x => ({...x, __proto__: proto})',
    'x => ({...x, get id() {return 1}})',
    'x => ({...x, run() {}})',
    'async x => ({...x, a: 1})',
    '(x, y) => ({...x, y})',
    'x => ({...x.nested, a: 1})',
    'x => [ ...x, 1 ]',
    'const make = () => ({ ...options, a: 1 });',
    'pipe(() => ({ ...options }), next);',
    'pipe(() => ({ a: 1, ...options }), next);',
    'pipe(() => ({ ...options, ...extra }), next);',
    'pipe(async () => ({ ...options, a: 1 }), next);',
    'import { pipe } from "other"; pipe(() => ({ ...options, a: 1 }), next);',
  ],
  invalid: [
    spread("(obj) => ({ ...obj, a: 1 });"),
    spread('request => ({...request, MessageBody: "hello"})'),
    spread('message => ({...message, visibleAt, ReceiptHandle: randomUUID()})'),
    spread('x => ({...x, status: normalize(x.status)})'),
    {
      code: "pipe(() => ({ ...options, typesExclude: compute(options) }), next);",
      errors: [{ messageId: "spreadClosedOver", data: { name: "options" } }],
    },
    {
      code: "pipe([() => ({ ...options, a: 1 }), next]);",
      errors: [{ messageId: "spreadClosedOver", data: { name: "options" } }],
    },
    {
      code: "pipe(tap(log), () => ({ ...options, a: 1 }), next);",
      errors: [{ messageId: "spreadClosedOver", data: { name: "options" } }],
    },
  ],
});

test("recommended rules report each shape once and accept the replacement", pipe(
    () => new Linter(),
    callProp("verify", `
      pipe(({ReceiptHandle}) => ({QueueUrl, ReceiptHandle}), send);
      pipe(request => ({...request, MessageBody: "hello"}), send);
      pipe(all({ ReceiptHandle: get("ReceiptHandle"), QueueUrl }), send);
      pipe(assign({MessageBody: "hello"}), send);
    `, [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, ["riocuru/no-manual-pick", "riocuru/no-manual-spread-assign"])),
  ));

test("projection drops the message body while an update preserves the queue URL", () =>
  pipe(
    { ReceiptHandle: "receipt", Body: "private" },
    all({ ReceiptHandle: get("ReceiptHandle"), QueueUrl: "local" }),
    tap((request) => assert.deepEqual(request, { ReceiptHandle: "receipt", QueueUrl: "local" })),
    assign({ MessageBody: "hello" }),
    tap(pipe(get("QueueUrl"), expectEqual("local"))),
  ));

test("all keeps a selected key for absent and nullish values", () =>
  pipe(
    [{}, { A: null }, { A: undefined }, { A: false }, { A: 0 }],
    map(all({ A: get("A"), B: 1 })),
    tap((rows) => assert.deepEqual(rows, [
      { A: undefined, B: 1 }, { A: null, B: 1 }, { A: undefined, B: 1 },
      { A: false, B: 1 }, { A: 0, B: 1 },
    ])),
  ));
