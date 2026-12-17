import callProp from "rubico/x/callProp.js";
import { definition, isEagerPipe, variableOf, isFunctionArg } from "./bindings.js";
import rubico from "rubico";
import identity from "rubico/x/identity.js";
import size from "rubico/x/size.js";
import isIn from "rubico/x/isIn.js";

const { and, eq, filter, get, gt, not, or, pipe, some, switchCase, tap } = rubico;

const isComputedExprType = isIn([
  "CallExpression",
  "MemberExpression",
  "NewExpression",
  "ChainExpression",
  "UnaryExpression",
  "UpdateExpression",
  "AssignmentExpression",
  "SequenceExpression",
  "TaggedTemplateExpression",
  "LogicalExpression",
  "ConditionalExpression",
  "BinaryExpression",
]);

// A Rubico stage, such as get("url") in a table of cases, is a function: a value, not a computation.
const hasComputedValue = (context) => (node) =>
  pipe(node,
    switchCase([
      not(Boolean),
      () => false,
      and([eq(get("type"), "CallExpression"), isFunctionArg(context)]),
      () => false,
      pipe(get("type"), isComputedExprType),
      () => true,
      and([eq(get("type"), "TemplateLiteral"), gt(get("expressions.length"), 0)]),
      () => true,
      eq(get("type"), "ObjectExpression"),
      pipe(
        get("properties"),
        some(
          or([
            get("computed"),
            and([eq(get("type"), "SpreadElement"), pipe(get("argument"), hasComputedValue(context))]),
            and([eq(get("type"), "Property"), pipe(get("value"), hasComputedValue(context))]),
          ]),
        ),
      ),
      eq(get("type"), "ArrayExpression"),
      pipe(get("elements"), some(hasComputedValue(context))),
      () => false,
    ]),
  );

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
  pipe(get("property.name"), isIn(["env", "argv"])),
]);

const exempt = or([
  and([eq(get("type"), "CallExpression"), isPromiseResolve]),
  and([eq(get("type"), "MemberExpression"), isProcessSource]),
]);

// Only report a const used once in the immediately following statement.
// Shared values, captured bindings and values from another scope stay valid.
const enclosingStatement = switchCase([
  eq(get("type"), "VariableDeclarator"),
  get("parent"),
  identity,
]);

const isTemporary = (context) =>
  and([
    eq(get("type"), "Identifier"),
    not(isFunctionArg(context)),
    (id) =>
      pipe(id,
        variableOf(context),
        and([
          eq(get("defs.0.parent.kind"), "const"),
          eq(get("defs.0.node.id.type"), "Identifier"),
          pipe(get("references"), filter(callProp("isRead")), eq(size, 1)),
          pipe(get("defs.0.node.init"), and([not(exempt), hasComputedValue(context)])),
          pipe(
            get("defs.0.parent"),
            (declaration) =>
              pipe(declaration,
                get("parent.body"),
                and([
                  Array.isArray,
                  (body) =>
                    eq(body[body.indexOf(declaration) + 1], enclosingStatement(id.parent.parent)),
                ]),
              ),
          ),
        ]),
      ),
  ]);

const reportWith = (context) => (message) => (node) => context.report({ node, message });

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow pre-computed, member-access, indexed, interpolated, or undefined inputs in eager pipe(data, ...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        isEagerPipe(context),
        // Imported factories may return a stage. A literal stage array disambiguates data.
        not(and([
          not(eq(get("arguments.1.type"), "ArrayExpression")),
          eq(get("arguments.0.type"), "CallExpression"),
          eq(get("arguments.0.callee.type"), "Identifier"),
          pipe(get("arguments.0.callee"), definition(context), eq(get("type"), "ImportBinding")),
        ])),
      ]),
      pipe(
        get("arguments.0"),
        switchCase([
          and([eq(get("type"), "Identifier"), eq(get("name"), "undefined")]),
          reportWith(context)("Use pipe(...)() instead of pipe(undefined, [...])."),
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
          exempt,
          identity,
          isTemporary(context),
          reportWith(context)("Move this single-use computation into the following pipeline."),
          and([eq(get("type"), "ObjectExpression"), hasComputedValue(context)]),
          reportWith(context)(
            "Data first: pass raw input into pipe(...) and derive fields with all({ ... }) or assign({ ... }).",
          ),
          hasComputedValue(context),
          reportWith(context)(
            "Data first: pass raw input into pipe(...) and move computations into stages.",
          ),
          identity,
        ]),
      ),
    ),
  }),
};
