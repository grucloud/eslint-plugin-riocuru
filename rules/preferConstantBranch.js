import { reportTo } from "./report.js";
import { and, callProp, eq, filter, forEach, get, gte, identity, isEmpty, isIn, not, or, pipe, size, some, switchCase, tap } from "riocuru";
import { combinatorName } from "./bindings.js";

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
const switchBranches = pipe(get("arguments"), (args) =>
  pipe(args, filter((argument, index) => pipe(index, or((odd) => odd % 2, eq(identity, size(args) - 1))))),
);

// The branch of when(p, f) and unless(p, f): the second argument only.
const conditionalBranch = pipe(
  get("arguments"),
  switchCase(gte(size, 2), (args) => [args[1]], () => []),
);

const branchesFor = (name) => switchCase(eq(name, "switchCase"), switchBranches, conditionalBranch);
const supported = isIn(["switchCase", "when", "unless"]);
const hasSpread = pipe(get("arguments"), some(eq(get("type"), "SpreadElement")));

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
    CallExpression: tap.if(
      not(hasSpread),
      (node) => pipe(
        node,
        get("callee"),
        combinatorName(context),
        tap.if(supported, (name) =>
          pipe(node, branchesFor(name), filter(isConstantArrow), forEach(report(context)(name))),
        ),
      ),
    ),
  }),
};
