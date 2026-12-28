import { reportTo } from "./report.js";
import { keepAdapter } from "./callbacks.js";
import { and, eq, get, identity, isEmpty, not, or, pipe, switchCase, when } from "riocuru";
import { combinatorName, comparisons, isDefinedLater, isFunctionArg, isPipe, stageMember } from "./bindings.js";

const isIdentityWrapper = and(
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "Identifier"),
  (node) => pipe(node, eq(get("body.name"), node.params[0].name)),
);

// The callee is a name, or a built-in that needs no receiver, such as Array.from
const isUnaryCallWrapper = (context) => and(
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "CallExpression"),
  pipe(get("body.callee"), or(eq(get("type"), "Identifier"), stageMember(context))),
  eq(get("body.arguments.length"), 1),
  eq(get("body.arguments.0.type"), "Identifier"),
  (node) => pipe(node, eq(get("body.arguments.0.name"), node.params[0].name)),
);

// The call a node is the first argument of: none otherwise
const callOfFirst = (node) =>
  pipe(node, get("parent"), switchCase(
    and(eq(get("type"), "CallExpression"), eq(get("arguments.0"), node)),
    identity,
    undefined,
  ));

// The call a stage opens, as the first stage of pipe(stage, ...) or pipe([stage, ...])
const openedCall = switchCase(
  (node) => pipe(node, and(eq(get("parent.type"), "ArrayExpression"), eq(get("parent.elements.0"), node))),
  pipe(get("parent"), callOfFirst),
  callOfFirst,
);

// pipe(...)() runs its first stage without a value: () => f() has nothing to drop there, and
// () => f(9) runs f on a constant, the pipe's input
const isCallFirstStage = (context) =>
  and(
    pipe(get("params"), isEmpty),
    not(get("async")),
    eq(get("body.type"), "CallExpression"),
    eq(get("body.callee.type"), "Identifier"),
    pipe(
      openedCall,
      and(
        Boolean,
        isPipe(context),
        eq(get("parent.type"), "CallExpression"),
        (call) => pipe(call, eq(get("parent.callee"), call)),
        pipe(get("parent.arguments"), isEmpty),
      ),
    ),
  );

// A literal is data: a name may hold a function, which pipe would compose
const isConstant = or(
  eq(get("type"), "Literal"),
  and(eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), isEmpty)),
);

const isNullaryFirstStage = (context) => and(isCallFirstStage(context), pipe(get("body.arguments"), isEmpty));

const isConstantFirstStage = (context) =>
  and(isCallFirstStage(context), eq(get("body.arguments.length"), 1), pipe(get("body.arguments.0"), isConstant));

const firstPipeStage = pipe(
  get("arguments.0"),
  when(eq(get("type"), "ArrayExpression"), get("elements.0")),
);

const isNullaryArrow = and(
  eq(get("type"), "ArrowFunctionExpression"),
  pipe(get("params"), isEmpty),
);

// () => eq(a, b)() and () => pipe(() => x, ...)() wrap a stage that already ignores its input
const isNullaryStageWrapper = (context) =>
  and(
    pipe(get("params"), isEmpty),
    not(get("async")),
    eq(get("body.type"), "CallExpression"),
    pipe(get("body.arguments"), isEmpty),
    eq(get("body.callee.type"), "CallExpression"),
    pipe(
      get("body.callee"),
      or(
        and(
          pipe(get("callee"), combinatorName(context), comparisons),
          eq(get("arguments.length"), 2),
          not(pipe(get("arguments.0"), isFunctionArg(context))),
          not(pipe(get("arguments.1"), isFunctionArg(context))),
        ),
        and(isPipe(context), pipe(firstPipeStage, isNullaryArrow)),
      ),
    ),
  );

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
    'ArrowFunctionExpression[body.type!="BlockStatement"]': switchCase(
      isIdentityWrapper,
      pipe(
        (node) => ({
          node,
          message: "Use identity from riocuru instead of (x) => x.",
        }),
        reportTo(context),
      ),
      and(isUnaryCallWrapper(context), not(keepAdapter(context)), not(isDefinedLater(context)("body.callee"))),
      (node) =>
        pipe(node,
          get("body.callee"),
          (callee) => context.sourceCode.getText(callee),
          (callee) => ({
            node,
            message: `Pass ${callee} directly instead of (${node.params[0].name}) => ${callee}(${node.params[0].name}).`,
          }),
          reportTo(context),
        ),
      isNullaryFirstStage(context),
      pipe(
        (node) => ({
          node,
          message: `Pass ${node.body.callee.name} directly instead of () => ${node.body.callee.name}(): pipe(...)() runs its first stage without a value.`,
        }),
        reportTo(context),
      ),
      isConstantFirstStage(context),
      (node) =>
        pipe(node,
          get("body"),
          (body) => ({ callee: body.callee.name, input: context.sourceCode.getText(body.arguments[0]) }),
          ({ callee, input }) => ({
            node,
            message: `Start the pipe with ${input} and pass ${callee} as its first stage instead of () => ${callee}(${input}).`,
          }),
          reportTo(context),
        ),
      isNullaryStageWrapper(context),
      (node) =>
        pipe(node,
          get("body.callee"),
          switchCase(
            isPipe(context),
            "pipe(...)",
            (callee) => context.sourceCode.getText(callee),
          ),
          (callee) => ({
            node,
            message: `Pass ${callee} directly instead of () => ${callee}().`,
          }),
          reportTo(context),
        ),
      identity,
    ),
  }),
};
