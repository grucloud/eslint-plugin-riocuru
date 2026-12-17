import { edgeAt } from "./preferFirstLast.js";
import rubico from "rubico";
import identity from "rubico/x/identity.js";
import callProp from "rubico/x/callProp.js";
import isIn from "rubico/x/isIn.js";
import { combinatorName, comparisons, declaredValue } from "./bindings.js";
import { isComputedArgument } from "./noComputedCallpropArgument.js";
import { hasRefInRange } from "./stageReferences.js";

const { and, eq, get, map, not, or, pipe, some, switchCase, tap } = rubico;

// A function in the other slot would become a second resolver.
const literal = or([
  eq(get("type"), "Literal"),
  and([eq(get("type"), "TemplateLiteral"), eq(get("expressions.length"), 0)]),
  and([
    eq(get("type"), "UnaryExpression"),
    pipe(get("operator"), isIn(["+", "-"])),
    eq(get("argument.type"), "Literal"),
  ]),
]);

const fixedValue = (context) =>
  or([literal, and([eq(get("type"), "Identifier"), pipe(declaredValue(context), literal)])]);

const methodCall = (context) =>
  switchCase([
    and([
      eq(get("arguments.length"), 2),
      pipe(get("callee"), combinatorName(context), comparisons),
    ]),
    switchCase([
      pipe(get("arguments.1"), fixedValue(context)),
      get("arguments.0"),
      pipe(get("arguments.0"), fixedValue(context)),
      get("arguments.1"),
      () => undefined,
    ]),
    identity,
  ]);

// Extracting a method must not detach an argument from its receiver.
const usesReceiver = (context, arrow) => (call) =>
  pipe(
    arrow,
    (node) => context.sourceCode.getDeclaredVariables(node),
    hasRefInRange([call.callee.range[1], call.range[1]]),
  );

const eligible = (context, arrow) =>
  and([
    eq(get("type"), "CallExpression"),
    not(edgeAt),
    eq(get("callee.type"), "MemberExpression"),
    not(get("callee.computed")),
    eq(get("callee.object.type"), "Identifier"),
    eq(get("callee.object.name"), arrow.params[0].name),
    not(usesReceiver(context, arrow)),
    pipe(get("arguments"), not(some(isComputedArgument))),
  ]);

const report = (context, node) => (call) =>
  context.report({
    node,
    message:
      'Use callProp("{{method}}"...) from rubico/x/callProp.js instead of ({{param}}) => {{param}}.{{method}}(...).',
    data: { param: node.params[0].name, method: call.callee.property.name },
  });

const methodText = (context) => (call) =>
  pipe(
    call,
    get("arguments"),
    map((arg) => context.sourceCode.getText(arg)),
    (args) => [JSON.stringify(call.callee.property.name), ...args],
    callProp("join", ", "),
    (args) => `callProp(${args})`,
  );

const reportComparison = (context, node) => (call) =>
  context.report({
    node,
    message: "Use {{op}}({{operands}}) with callProp from rubico/x/callProp.js instead of wrapping the comparison in an arrow.",
    data: {
      op: context.sourceCode.getText(node.body.callee),
      operands: pipe(
        node,
        get("body.arguments"),
        map(switchCase([
          eq(identity, call),
          methodText(context),
          (arg) => context.sourceCode.getText(arg),
        ])),
        callProp("join", ", "),
      ),
    },
  });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer callProp for method wrappers and method calls compared with fixed values",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        not(get("async")),
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
      ]),
      (node) => pipe(
        node,
        get("body"),
        methodCall(context),
        tap.if(eligible(context, node), switchCase([
          (call) => eq(call, node.body),
          report(context, node),
          reportComparison(context, node),
        ])),
      ),
    ),
  }),
};
