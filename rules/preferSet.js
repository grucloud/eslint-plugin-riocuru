import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import first from "rubico/x/first.js";
import identity from "rubico/x/identity.js";
import isString from "rubico/x/isString.js";
import last from "rubico/x/last.js";
import prepend from "rubico/x/prepend.js";
import size from "rubico/x/size.js";
import when from "rubico/x/when.js";
import { calls, isPipe, pipeStages } from "./bindings.js";

const { and, assign, eq, get, not, or, pipe, switchCase, tap } = rubico;

// A key set can address: a name, or a string without the path separators.
const keyName = switchCase([
  eq(get("type"), "Identifier"), get("name"),
  pipe(get("value"), isString), get("value"),
  () => undefined,
]);
const plainKey = and([isString, not(callProp("includes", ".")), not(callProp("includes", "["))]);

// assign({ key: value }), with one property and a plain key
const soleProperty = (context) => and([
  calls(context)("assign"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "ObjectExpression"),
  eq(get("arguments.0.properties.length"), 1),
  pipe(get("arguments.0.properties.0"), and([
    eq(get("type"), "Property"),
    eq(get("kind"), "init"),
    not(get("computed")),
    not(get("method")),
    pipe(get("key"), keyName, plainKey),
  ])),
]);
const keyOf = pipe(get("arguments.0.properties.0.key"), keyName);
const valueOf = get("arguments.0.properties.0.value");

// () => value, which ignores the object: set calls it the same way
const constantArrow = and([
  eq(get("type"), "ArrowFunctionExpression"),
  eq(get("params.length"), 0),
  not(eq(get("body.type"), "BlockStatement")),
]);
// A literal set can hold as is. A regular expression is an object that keeps state, and stays in its arrow.
const literal = or([
  and([eq(get("type"), "Literal"), not(get("regex"))]),
  and([eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), size, eq(identity, 0))]),
]);

// pipe(get("key"), assign({ ... })): the nested update of the field key, read without a default
const nestedUpdate = (context) => (key) => and([
  eq(get("type"), "CallExpression"),
  isPipe(context),
  pipe(pipeStages, size, eq(identity, 2)),
  pipe(pipeStages, first, and([
    eq(get("type"), "CallExpression"),
    calls(context)("get"),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.value"), key),
  ])),
  pipe(pipeStages, last, soleProperty(context)),
]);

// The path and the constant resolver of an update, nested or not: { path: "order.status", value }
const updateOf = (context) => (node) => pipe(node,
  valueOf,
  switchCase([
    constantArrow, (value) => ({ path: keyOf(node), value }),
    pipe(node, keyOf, nestedUpdate(context)), pipe(
      pipeStages,
      last,
      updateOf(context),
      when(Boolean, assign({ path: pipe(get("path"), prepend(`${keyOf(node)}.`)) })),
    ),
    () => undefined,
  ]),
);

// The assign around a nested update reports it, with the whole path.
const outerAssign = pipe(
  get("parent"),
  when(eq(get("type"), "ArrayExpression"), get("parent")),
  get("parent.parent.parent"),
);
const isNested = (context) => pipe(
  outerAssign,
  and([eq(get("type"), "CallExpression"), soleProperty(context), (outer) => pipe(outer, valueOf, pipe(outer, keyOf, nestedUpdate(context)))]),
);

const worthIt = or([pipe(get("path"), callProp("includes", ".")), pipe(get("value.body"), literal)]);
const valueText = (context) => switchCase([
  pipe(get("body"), literal), pipe(get("body"), (body) => context.sourceCode.getText(body)),
  (value) => context.sourceCode.getText(value),
]);

const report = (context) => (node) => pipe(node,
  updateOf(context),
  (update) => ({
    node,
    messageId: "prefer",
    data: { path: update.path, value: valueText(context)(update.value) },
  }),
  context.report.bind(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer riocuru set for a nested update or a constant field" },
    schema: [],
    messages: { prefer: 'Use set("{{path}}", {{value}}) from rubico to update one field.' },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        soleProperty(context),
        pipe(updateOf(context), and([Boolean, worthIt])),
        not(isNested(context)),
      ]),
      report(context),
    ),
  }),
};
