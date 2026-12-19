import { and, callProp, eq, filter, forEach, get, identity, isEmpty, not, or, pipe, size, some, tap } from "riocuru";
import { calls } from "./bindings.js";

// A value that is the same at every call: a string, a number, a boolean, null, undefined, a template without ${}.
// A regex literal is an object with its own lastIndex, and an array or an object literal is a new one at each call:
// they stay in their arrow.
const isConstant = or(
  and(eq(get("type"), "Literal"), not(get("regex"))),
  and(eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), isEmpty)),
  and(eq(get("type"), "Identifier"), eq(get("name"), "undefined")),
  and(eq(get("type"), "UnaryExpression"), eq(get("operator"), "-"), eq(get("argument.type"), "Literal")),
);

// () => "UP": an arrow without parameters that returns a constant.
const isConstantArrow = and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  pipe(get("params"), isEmpty),
  pipe(get("body"), isConstant),
);

// The branches of switchCase(p1, f1, p2, f2, fallback): the odd arguments and the last one.
// A spread argument hides the positions.
const branchesOf = pipe(get("arguments"), (args) =>
  pipe(args, filter((argument, index) => pipe(index, or((odd) => odd % 2, eq(identity, size(args) - 1))))),
);
const hasSpread = pipe(get("arguments"), some(eq(get("type"), "SpreadElement")));

const report = (context) => (arrow) => pipe(arrow,
  get("body"),
  (body) => context.sourceCode.getText(body),
  (value) => ({
    node: arrow,
    messageId: "constant",
    data: { value },
    fix: callProp("replaceText", arrow, value),
  }),
  (descriptor) => context.report(descriptor),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Pass a constant branch of switchCase as the value itself, not an arrow returning it" },
    fixable: "code",
    schema: [],
    messages: {
      constant: "Pass {{value}} itself: switchCase returns a branch that is not a function as it is.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(calls(context)("switchCase"), not(hasSpread)),
      pipe(branchesOf, filter(isConstantArrow), forEach(report(context))),
    ),
  }),
};
