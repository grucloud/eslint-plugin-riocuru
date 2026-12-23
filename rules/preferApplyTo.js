import { reportTo } from "./report.js";
import { and, callProp, eq, get, isEmpty, map, not, or, pipe, tap } from "riocuru";
import { hasRefInRange } from "./stageReferences.js";

const isNonRegexLiteral = and(eq(get("type"), "Literal"), not(get("regex")));

const isStaticMember = (node) => pipe(
  node,
  and(
    eq(get("type"), "MemberExpression"),
    not(get("computed")),
    not(get("optional")),
    pipe(get("object"), or(eq(get("type"), "Identifier"), isStaticMember)),
  ),
);

const isStaticValue = or(
  eq(get("type"), "Identifier"),
  isNonRegexLiteral,
  and(eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), isEmpty)),
  and(eq(get("type"), "UnaryExpression"), eq(get("operator"), "-"), pipe(get("argument"), isNonRegexLiteral)),
  isStaticMember,
);

// fn => fn(x) with a fixed x that does not read fn
const passesStaticValue = (context) => and(
  eq(get("body.arguments.length"), 1),
  pipe(get("body.arguments.0"), isStaticValue),
  (node) => pipe(
    node,
    (arrow) => context.sourceCode.getDeclaredVariables(arrow),
    not(hasRefInRange(node.body.arguments[0].range)),
  ),
);

const isApplyToArrow = (context) => and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "CallExpression"),
  not(get("body.optional")),
  eq(get("body.callee.type"), "Identifier"),
  (node) => pipe(node, eq(get("body.callee.name"), node.params[0].name)),
  or(pipe(get("body.arguments"), isEmpty), passesStaticValue(context)),
);

const report = (context) => (node) => pipe(
  node,
  get("body.arguments"),
  map((arg) => context.sourceCode.getText(arg)),
  callProp("join", ", "),
  (arg) => ({ node, messageId: "preferApplyTo", data: { arg } }),
  reportTo(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer applyTo(value) over handler => handler(value), and applyTo() over handler => handler()" },
    schema: [],
    messages: {
      preferApplyTo: "Use applyTo({{arg}}) from riocuru.",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(isApplyToArrow(context), report(context)),
  }),
};
