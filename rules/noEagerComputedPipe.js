import rubico from "rubico";
import identity from "rubico/x/identity.js";
import isIn from "rubico/x/isIn.js";

const { and, eq, get, gt, not, pipe, some, switchCase, tap } = rubico;

const isComputedExprType = isIn([
  "CallExpression",
  "LogicalExpression",
  "ConditionalExpression",
  "BinaryExpression",
]);

const hasComputedValue = (node) =>
  pipe(node, [
    switchCase([
      not(Boolean),
      () => false,
      pipe([get("type"), isComputedExprType]),
      () => true,
      eq(get("type"), "ObjectExpression"),
      pipe([
        get("properties"),
        some(and([eq(get("type"), "Property"), pipe([get("value"), hasComputedValue])])),
      ]),
      eq(get("type"), "ArrayExpression"),
      pipe([get("elements"), some(hasComputedValue)]),
      () => false,
    ]),
  ]);

const isPromiseResolve = and([
  eq(get("callee.type"), "MemberExpression"),
  eq(get("callee.object.name"), "Promise"),
  eq(get("callee.property.name"), "resolve"),
]);

const isProcessSource = and([
  eq(get("object.type"), "Identifier"),
  eq(get("object.name"), "process"),
  not(get("computed")),
  eq(get("property.type"), "Identifier"),
  pipe([get("property.name"), isIn(["env", "argv"])]),
]);

const reportWith = (context) => (message) => (node) => context.report({ node, message });

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow pre-computed, member-access, indexed, interpolated, or undefined inputs in eager pipe(data, [...])",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        eq(get("callee.type"), "Identifier"),
        eq(get("callee.name"), "pipe"),
        eq(get("arguments.length"), 2),
        eq(get("arguments.1.type"), "ArrayExpression"),
      ]),
      pipe([
        get("arguments.0"),
        switchCase([
          and([eq(get("type"), "Identifier"), eq(get("name"), "undefined")]),
          reportWith(context)("Use pipe([...])() instead of pipe(undefined, [...])."),
          and([eq(get("type"), "TemplateLiteral"), gt(get("expressions.length"), 0)]),
          reportWith(context)("Do not interpolate in eager pipe input; derive it as a stage."),
          and([eq(get("type"), "MemberExpression"), get("computed")]),
          reportWith(context)(
            "Avoid indexed lookup in eager pipe input; use callProp('at', ...) or get(...).",
          ),
          and([eq(get("type"), "MemberExpression"), not(isProcessSource)]),
          reportWith(context)(
            "Avoid member access in eager pipe input; pass the base object and use get(...) as the first stage.",
          ),
          and([eq(get("type"), "CallExpression"), not(isPromiseResolve)]),
          reportWith(context)(
            "Data first: pass raw input into pipe(...) and move computations into stages.",
          ),
          and([eq(get("type"), "ObjectExpression"), hasComputedValue]),
          reportWith(context)(
            "Data first: pass raw input into pipe(...) and derive fields with all({ ... }) or assign({ ... }).",
          ),
          identity,
        ]),
      ]),
    ),
  }),
};
