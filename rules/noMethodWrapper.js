import { edgeAt } from "./preferFirstLast.js";
import rubico from "rubico";
import { isComputedArgument } from "./noComputedCallpropArgument.js";
import { hasRefInRange } from "./stageReferences.js";

const { and, eq, get, not, pipe, some, tap } = rubico;

// Extracting a method must not detach an argument from its receiver.
const usesReceiver = (context) => (node) =>
  pipe(node, [
    (arrow) => context.sourceCode.getDeclaredVariables(arrow),
    hasRefInRange([node.body.callee.range[1], node.body.range[1]]),
  ]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer callProp('method', ...args) from rubico/x/callProp.js over (x) => x.method(...args)",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        pipe([get("body"), not(edgeAt)]),
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
        eq(get("body.callee.type"), "MemberExpression"),
        not(get("body.callee.computed")),
        eq(get("body.callee.object.type"), "Identifier"),
        (node) => pipe(node, [eq(get("body.callee.object.name"), node.params[0].name)]),
        not(usesReceiver(context)),
        pipe([get("body.arguments"), not(some(isComputedArgument))]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            'Use callProp("{{method}}"...) from rubico/x/callProp.js instead of ({{param}}) => {{param}}.{{method}}(...).',
          data: {
            param: node.params[0].name,
            method: node.body.callee.property.name,
          },
        }),
    ),
  }),
};
