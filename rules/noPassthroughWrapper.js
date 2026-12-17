import { keepAdapter } from "./callbacks.js";
import identity from "rubico/x/identity.js";
import unless from "rubico/x/unless.js";
import rubico from "rubico";
import { isPipe, stageMember } from "./bindings.js";

const { and, eq, get, not, or, pipe, switchCase } = rubico;

const isIdentityWrapper = and([
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "Identifier"),
  (node) => pipe(node, eq(get("body.name"), node.params[0].name)),
]);

// The callee is a name, or a built-in that needs no receiver, such as Array.from
const isUnaryCallWrapper = (context) => and([
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "CallExpression"),
  pipe(get("body.callee"), or([eq(get("type"), "Identifier"), stageMember(context)])),
  eq(get("body.arguments.length"), 1),
  eq(get("body.arguments.0.type"), "Identifier"),
  (node) => pipe(node, eq(get("body.arguments.0.name"), node.params[0].name)),
]);

// The call a node is the first argument of: none otherwise
const callOfFirst = (node) =>
  pipe(node, get("parent"), unless(
    and([eq(get("type"), "CallExpression"), eq(get("arguments.0"), node)]),
    () => undefined,
  ));

// The call a stage opens, as the first stage of pipe(stage, ...) or pipe([stage, ...])
const openedCall = switchCase([
  (node) => pipe(node, and([eq(get("parent.type"), "ArrayExpression"), eq(get("parent.elements.0"), node)])),
  pipe(get("parent"), callOfFirst),
  callOfFirst,
]);

// pipe(...)() runs its first stage without a value: () => f() has nothing to drop there
const isNullaryFirstStage = (context) =>
  and([
    eq(get("params.length"), 0),
    not(get("async")),
    eq(get("body.type"), "CallExpression"),
    eq(get("body.callee.type"), "Identifier"),
    eq(get("body.arguments.length"), 0),
    pipe(
      openedCall,
      and([
        Boolean,
        isPipe(context),
        eq(get("parent.type"), "CallExpression"),
        (call) => pipe(call, eq(get("parent.callee"), call)),
        eq(get("parent.arguments.length"), 0),
      ]),
    ),
  ]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow redundant wrapper arrows (x) => x and (x) => fn(x) while preserving method receivers; () => fn() drops the value a stage gets, and stays, except as the first stage of pipe(...)()",
    },
    schema: [],
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type!="BlockStatement"]': switchCase([
      isIdentityWrapper,
      (node) =>
        context.report({
          node,
          message: "Use identity from rubico/x instead of (x) => x.",
        }),
      and([isUnaryCallWrapper(context), not(keepAdapter(context))]),
      (node) =>
        pipe(node,
          get("body.callee"),
          (callee) => context.sourceCode.getText(callee),
          (callee) => ({
            node,
            message: `Pass ${callee} directly instead of (${node.params[0].name}) => ${callee}(${node.params[0].name}).`,
          }),
          (descriptor) => context.report(descriptor),
        ),
      isNullaryFirstStage(context),
      (node) =>
        context.report({
          node,
          message: `Pass ${node.body.callee.name} directly instead of () => ${node.body.callee.name}(): pipe(...)() runs its first stage without a value.`,
        }),
      identity,
    ]),
  }),
};
