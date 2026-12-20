import { reportTo } from "./report.js";
import { and, callProp, eq, get, isEmpty, not, or, pipe, tap } from "riocuru";
import { visitBranches } from "./branches.js";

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

const report = (context) => (name) => (arrow) => pipe(arrow,
  get("body"),
  (body) => context.sourceCode.getText(body),
  (value) => ({
    node: arrow,
    messageId: "constant",
    data: { name, value },
    fix: callProp("replaceText", arrow, value),
  }),
  reportTo(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Pass a constant branch of switchCase, when, or unless as the value itself, not an arrow returning it",
    },
    fixable: "code",
    schema: [],
    messages: {
      constant: "Pass {{value}} itself: {{name}} returns a branch that is not a function as it is.",
    },
  },
  create: (context) => ({
    CallExpression: visitBranches(context)((name) => tap.if(isConstantArrow, report(context)(name))),
  }),
};
