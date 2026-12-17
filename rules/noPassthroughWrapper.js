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

// pipe(...)() runs its first stage without a value: () => f() has nothing to drop there, and
// () => f(9) runs f on a constant, the pipe's input
const isCallFirstStage = (context) =>
  and([
    eq(get("params.length"), 0),
    not(get("async")),
    eq(get("body.type"), "CallExpression"),
    eq(get("body.callee.type"), "Identifier"),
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

// A literal is data: a name may hold a function, which pipe would compose
const isConstant = or([
  eq(get("type"), "Literal"),
  and([eq(get("type"), "TemplateLiteral"), eq(get("expressions.length"), 0)]),
]);

const isNullaryFirstStage = (context) => and([isCallFirstStage(context), eq(get("body.arguments.length"), 0)]);

const isConstantFirstStage = (context) =>
  and([isCallFirstStage(context), eq(get("body.arguments.length"), 1), pipe(get("body.arguments.0"), isConstant)]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow redundant wrapper arrows (x) => x and (x) => fn(x) while preserving method receivers; () => fn() drops the value a stage gets, and stays, except as the first stage of pipe(...)(), where () => fn(constant) starts the pipe with the constant",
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
      isConstantFirstStage(context),
      (node) =>
        pipe(node,
          get("body"),
          (body) => ({ callee: body.callee.name, input: context.sourceCode.getText(body.arguments[0]) }),
          ({ callee, input }) => ({
            node,
            message: `Start the pipe with ${input} and pass ${callee} as its first stage instead of () => ${callee}(${input}).`,
          }),
          (descriptor) => context.report(descriptor),
        ),
      identity,
    ]),
  }),
};
