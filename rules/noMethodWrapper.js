import { nativeCompact } from "./preferCompact.js";
import { nativeLines } from "./preferLines.js";
import { nativeLastSlice } from "./preferLastSlice.js";
import { sumsValues } from "./preferSum.js";
import { reportTo } from "./report.js";
import { helperOf, inPlaceNotice, shortcutKind } from "./noCallpropMethod.js";
import { edgeAt } from "./preferFirstLast.js";
import { nativeReduceRight } from "./preferReduceRight.js";
import { all, and, assign, eq, get, identity, isEmpty, isIn, map, not, or, pipe, prepend, some, switchCase, tap, join } from "riocuru";
import { combinatorName, comparisons, declaredValue } from "./bindings.js";
import { isComputedArgument } from "./noComputedCallpropArgument.js";
import { hasRefInRange } from "./stageReferences.js";

// A function in the other slot would become a second resolver.
const literal = or(
  eq(get("type"), "Literal"),
  and(eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), isEmpty)),
  and(
    eq(get("type"), "UnaryExpression"),
    pipe(get("operator"), isIn(["+", "-"])),
    eq(get("argument.type"), "Literal"),
  ),
);

const fixedValue = (context) =>
  or(literal, and(eq(get("type"), "Identifier"), pipe(declaredValue(context), literal)));

const methodCall = (context) =>
  switchCase(
    and(
      eq(get("arguments.length"), 2),
      pipe(get("callee"), combinatorName(context), comparisons),
    ),
    switchCase(
      pipe(get("arguments.1"), fixedValue(context)),
      get("arguments.0"),
      pipe(get("arguments.0"), fixedValue(context)),
      get("arguments.1"),
      undefined,
    ),
    identity,
  );

// Extracting a method must not detach an argument from its receiver.
const usesReceiver = (context, arrow) => (call) =>
  pipe(
    arrow,
    (node) => context.sourceCode.getDeclaredVariables(node),
    hasRefInRange([call.callee.range[1], call.range[1]]),
  );

const eligible = ({ context, arrow }) =>
  and(
    eq(get("type"), "CallExpression"),
    not(edgeAt),
    not(nativeReduceRight),
    not(nativeCompact(context)),
    not(nativeLines),
    not(nativeLastSlice),
    not(and(eq(get("callee.property.name"), "reduce"), sumsValues)),
    eq(get("callee.type"), "MemberExpression"),
    not(get("callee.computed")),
    eq(get("callee.object.type"), "Identifier"),
    eq(get("callee.object.name"), arrow.params[0].name),
    not(usesReceiver(context, arrow)),
    pipe(get("arguments"), not(some(isComputedArgument))),
  );

// A call which changes its input, such as sort(), with a helper which returns a copy
const isInPlace = (call) => and(not(eq("callProp")), () => inPlaceNotice(call.callee.property.name));

const methodText = (context) =>
  pipe(
    all({ method: get("callee.property.name"), args: get("arguments") }),
    assign({
      kind: switchCase(
        and(
          pipe(get("method"), isIn(["findLast", "findLastIndex"])),
          eq(get("args.length"), 1),
          not(eq(get("args.0.type"), "SpreadElement")),
        ),
        "curried",
        shortcutKind,
      ),
      parts: pipe(get("args"), map((arg) => context.sourceCode.getText(arg))),
    }),
    switchCase(
      and(eq(get("method"), "toString"), pipe(get("parts"), isEmpty)),
      () => ({ helper: "String", text: "String" }),
      eq(get("kind"), "unary"),
      all({ helper: pipe(get("method"), helperOf), text: pipe(get("method"), helperOf) }),
      eq(get("kind"), "curried"),
      ({ method, parts }) => pipe(method, helperOf, (helper) => ({ helper, text: `${helper}(${parts.join(", ")})` })),
      ({ method, parts }) => ({
        helper: "callProp",
        text: `callProp(${pipe(parts, prepend(JSON.stringify(method)), join(", "))})`,
      }),
    ),
  );

const report = (context, node) => (call) =>
  pipe(
    call,
    methodText(context),
    ({ helper, text }) => ({
      node,
      message: pipe(
        helper,
        switchCase(
          isInPlace(call),
          "Use {{text}} from riocuru instead of wrapping .{{method}}() in an arrow. {{notice}}",
          eq("String"),
          'Use String instead of ({{param}}) => {{param}}.toString(). If the value can be missing, assert it first: String(undefined) is "undefined".',
          eq("callProp"),
          'Use callProp("{{method}}"...) from riocuru instead of ({{param}}) => {{param}}.{{method}}(...).',
          "Use {{text}} from riocuru instead of ({{param}}) => {{param}}.{{method}}(...).",
        ),
      ),
      data: {
        text,
        param: node.params[0].name,
        method: call.callee.property.name,
        notice: inPlaceNotice(call.callee.property.name),
      },
    }),
    reportTo(context),
  );

const reportComparison = (context, node) => (call) =>
  pipe(
    call,
    methodText(context),
    ({ helper, text }) => ({
      node,
      message: pipe(
        helper,
        switchCase(
          isInPlace(call),
          "Use {{op}}({{operands}}) with {{helper}} from riocuru. {{notice}}",
          eq("String"),
          "Use {{op}}({{operands}}) instead of wrapping the comparison in an arrow.",
          "Use {{op}}({{operands}}) with {{helper}} from riocuru instead of wrapping the comparison in an arrow.",
        ),
      ),
      data: {
        helper,
        notice: inPlaceNotice(call.callee.property.name),
        op: context.sourceCode.getText(node.body.callee),
        operands: pipe(
          node,
          get("body.arguments"),
          map(switchCase(eq(call), text, (arg) => context.sourceCode.getText(arg))),
          join(", "),
        ),
      },
    }),
    reportTo(context),
  );

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer a matching riocuru helper or callProp for method wrappers and comparisons",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(
        not(get("async")),
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
      ),
      (node) => pipe(
        node,
        get("body"),
        methodCall(context),
        tap.if(eligible({ context, arrow: node }), switchCase(
          eq(node.body),
          report(context, node),
          reportComparison(context, node),
        )),
      ),
    ),
  }),
};
