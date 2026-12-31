import { and, assign, callProp, eq, first, get, isEmpty, isString, last, not, or, pipe, prepend, size, switchCase, tap, when } from "riocuru";
import { calls, isPipe, pipeStages } from "./bindings.js";

// A key set can address: a name, or a string without the path separators.
const keyName = switchCase(
  eq(get("type"), "Identifier"), get("name"),
  pipe(get("value"), isString), get("value"),
  undefined,
);
const plainKey = and(isString, not(callProp("includes", ".")), not(callProp("includes", "[")));

// assign({ key: value }), with one property and a plain key
const soleProperty = (context) => and(
  calls(context)("assign"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "ObjectExpression"),
  eq(get("arguments.0.properties.length"), 1),
  pipe(get("arguments.0.properties.0"), and(
    eq(get("type"), "Property"),
    eq(get("kind"), "init"),
    not(get("computed")),
    not(get("method")),
    pipe(get("key"), keyName, plainKey),
  )),
);
const keyOf = pipe(get("arguments.0.properties.0.key"), keyName);
const valueOf = get("arguments.0.properties.0.value");

// () => value, which ignores the object: set calls it the same way
const constantArrow = and(
  eq(get("type"), "ArrowFunctionExpression"),
  pipe(get("params"), isEmpty),
  not(eq(get("body.type"), "BlockStatement")),
);
// A literal set can hold as is. A regular expression is an object that keeps state, and stays in its arrow.
const literal = or(
  and(eq(get("type"), "Literal"), not(get("regex"))),
  and(eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), isEmpty)),
);

// pipe(get("key"), assign({ ... })): the nested update of the field key, read without a default
const nestedUpdate = (context) => (key) => and(
  eq(get("type"), "CallExpression"),
  isPipe(context),
  pipe(pipeStages, size, eq(2)),
  pipe(pipeStages, first, and(
    eq(get("type"), "CallExpression"),
    calls(context)("get"),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.value"), key),
  )),
  pipe(pipeStages, last, soleProperty(context)),
);

// The path and the constant resolver of an update, nested or not: { path: "order.status", value }
const updateOf = (context) => (node) => pipe(node,
  valueOf,
  switchCase(
    constantArrow, (value) => ({ path: keyOf(node), value }),
    pipe(node, keyOf, nestedUpdate(context)), pipe(
      pipeStages,
      last,
      updateOf(context),
      when(Boolean, assign({ path: pipe(get("path"), prepend(`${keyOf(node)}.`)) })),
    ),
    undefined,
  ),
);

// The assign around a nested update reports it, with the whole path.
const outerAssign = pipe(
  get("parent"),
  when(eq(get("type"), "ArrayExpression"), get("parent")),
  get("parent.parent.parent"),
);
const isNested = (context) => pipe(
  outerAssign,
  and(eq(get("type"), "CallExpression"), soleProperty(context), (outer) => pipe(outer, valueOf, pipe(outer, keyOf, nestedUpdate(context)))),
);

const worthIt = or(pipe(get("path"), callProp("includes", ".")), pipe(get("value.body"), literal));
const valueText = (context) => switchCase(
  pipe(get("body"), literal), pipe(get("body"), (body) => context.sourceCode.getText(body)),
  (value) => context.sourceCode.getText(value),
);

// The assign calls which prefer-set replaces, the ones inside a nested update included
export const isSetUpdate = (context) => and(
  soleProperty(context),
  pipe(updateOf(context), and(Boolean, worthIt)),
);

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
    messages: { prefer: 'Use set("{{path}}", {{value}}) from riocuru to update one field.' },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        isSetUpdate(context),
        not(isNested(context)),
      ),
      report(context),
    ),
  }),
};
