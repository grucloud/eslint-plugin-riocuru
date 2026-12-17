import identity from "rubico/x/identity.js";
import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import { declaredValue, definition, isPipe } from "./bindings.js";

const { and, eq, get, gt, not, or, pipe, some, switchCase } = rubico;

// Collection callbacks receive more than the item. A rest parameter and
// `arguments` can observe these arguments even without a second formal.
const usesExtraArgs = or([
  gt(get("params.length"), 1),
  eq(get("params.0.type"), "RestElement"),
  eq(get("type"), "FunctionExpression"),
  eq(get("type"), "FunctionDeclaration"),
]);

const sensitiveBuiltin = or([eq(get("name"), "parseInt"), eq(get("property.name"), "parseInt")]);

const passedAsArgument = and([
  eq(get("identifier.parent.type"), "CallExpression"),
  (ref) => pipe(ref, not(eq(get("identifier.parent.callee"), ref.identifier))),
]);

const usedAsCallback = (context) =>
  and([
    eq(get("parent.type"), "VariableDeclarator"),
    pipe(
      (node) => context.sourceCode.getDeclaredVariables(node.parent),
      some(pipe(get("references"), some(passedAsArgument))),
    ),
  ]);

const resolveCallback = (context) =>
  switchCase([eq(get("type"), "Identifier"), declaredValue(context), identity]);

// A stage after the first argument of pipe(...) gets one value: the previous stage's result.
const laterPipeStage = (context) => (node) =>
  pipe(node, get("parent"), and([isPipe(context), not(eq(get("arguments.0"), node))]));

// Keep opaque callbacks passed to other functions. Their caller may supply
// an index, an error or additional resolver arguments.
export const keepAdapter = (context) =>
  or([
    pipe(get("body.callee"), sensitiveBuiltin),
    pipe(get("body.callee"), declaredValue(context), usesExtraArgs),
    and([eq(get("parent.type"), "CallExpression"), not(laterPipeStage(context))]),
    eq(get("parent.type"), "NewExpression"),
    usedAsCallback(context),
  ]);

// Reject nested calls and updates, including inside arithmetic expressions.
const simpleBody = (node) =>
  pipe(node,
    or([
      pipe(get("type"), isIn(["Identifier", "Literal"])),
      and([
        eq(get("type"), "MemberExpression"),
        not(get("computed")),
        pipe(get("object"), simpleBody),
      ]),
      and([
        eq(get("type"), "BinaryExpression"),
        pipe(get("left"), simpleBody),
        pipe(get("right"), simpleBody),
      ]),
    ]),
  );

export const canCombine = (context) =>
  and([
    not(sensitiveBuiltin),
    not(
      and([
        eq(get("type"), "Identifier"),
        pipe(definition(context), eq(get("type"), "ImportBinding")),
      ]),
    ),
    pipe(
      resolveCallback(context),
      or([
        not(Boolean),
        and([
          eq(get("type"), "ArrowFunctionExpression"),
          not(get("async")),
          not(usesExtraArgs),
          pipe(get("body"), simpleBody),
        ]),
        and([
          eq(get("type"), "CallExpression"),
          pipe(get("callee.name"), isIn(["get", "eq", "lt", "lte", "gt", "gte"])),
        ]),
      ]),
    ),
  ]);
