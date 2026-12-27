import { and, callProp, eq, every, get, gt, identity, isIn, isString, not, or, pipe, some, switchCase } from "riocuru";
import { calls, combinatorName, declaredValue, definition, isEagerPipe, isPipe } from "./bindings.js";

// Collection callbacks receive more than the item. A rest parameter and
// `arguments` can observe these arguments even without a second formal.
const usesExtraArgs = or(
  gt(get("params.length"), 1),
  eq(get("params.0.type"), "RestElement"),
  eq(get("type"), "FunctionExpression"),
  eq(get("type"), "FunctionDeclaration"),
);

const sensitiveBuiltin = or(eq(get("name"), "parseInt"), eq(get("property.name"), "parseInt"));

const passedAsArgument = and(
  eq(get("identifier.parent.type"), "CallExpression"),
  (ref) => pipe(ref, not(eq(get("identifier.parent.callee"), ref.identifier))),
);

const usedAsCallback = (context) =>
  and(
    eq(get("parent.type"), "VariableDeclarator"),
    pipe(
      pipe(get("parent"), (parent) => context.sourceCode.getDeclaredVariables(parent)),
      some(pipe(get("references"), some(passedAsArgument))),
    ),
  );

const resolveCallback = (context) =>
  switchCase(eq(get("type"), "Identifier"), declaredValue(context), identity);

// A stage after the first argument of pipe(...) gets one value: the previous stage's result.
const laterPipeStage = (context) => (node) =>
  pipe(node, get("parent"), and(isPipe(context), not(eq(get("arguments.0"), node))));

// switchCase, when and unless pass their own arguments to each test and branch, and a composed pipe passes them to its
// first stage: these get one value when the call itself does.
const forwardsArguments = isIn(["switchCase", "when", "unless"]);
const forwardedStage = (context) => (node) =>
  pipe(node, get("parent"), and(
    eq(get("type"), "CallExpression"),
    or(
      pipe(get("callee"), combinatorName(context), forwardsArguments),
      and(isPipe(context), eq(get("arguments.0"), node), not(isEagerPipe(context))),
    ),
    (call) => singleValue(context)(call),
  ));
const singleValue = (context) => or(laterPipeStage(context), forwardedStage(context));

// tap forwards all arguments. Keep the adapter when a collection or another
// caller can supply extra values that console would also print.
const consoleTap = (context) =>
  and(
    eq(get("body.callee.object.name"), "console"),
    pipe(
      get("parent"),
      and(
        calls(context)("tap"),
        eq(get("arguments.length"), 1),
        or(
          singleValue(context),
          and(not(eq(get("parent.type"), "CallExpression")), not(usedAsCallback(context))),
          (call) => pipe(call, and(eq(get("parent.callee"), call), eq(get("parent.arguments.length"), 1))),
        ),
      ),
    ),
  );

// Keep opaque callbacks passed to other functions. Their caller may supply
// an index, an error or additional resolver arguments.
export const keepAdapter = (context) =>
  or(
    pipe(get("body.callee"), sensitiveBuiltin),
    pipe(get("body.callee"), declaredValue(context), usesExtraArgs),
    and(eq(get("parent.type"), "CallExpression"), not(singleValue(context)), not(consoleTap(context))),
    eq(get("parent.type"), "NewExpression"),
    usedAsCallback(context),
  );

// String methods that only read their receiver and arguments
const stringMethods = isIn([
  "at", "charAt", "endsWith", "includes", "indexOf", "lastIndexOf", "padEnd", "padStart", "slice", "split",
  "startsWith", "substring", "toLowerCase", "toUpperCase", "trim", "trimEnd", "trimStart",
]);

// Reject nested calls and updates, including inside arithmetic expressions. Calls of string methods and of
// regex.test, on simple values, read only.
const simpleBody = (node) =>
  pipe(node,
    or(
      pipe(get("type"), isIn(["Identifier", "Literal"])),
      readingCall,
      and(
        eq(get("type"), "MemberExpression"),
        not(get("computed")),
        pipe(get("object"), simpleBody),
      ),
      and(
        eq(get("type"), "BinaryExpression"),
        pipe(get("left"), simpleBody),
        pipe(get("right"), simpleBody),
      ),
    ),
  );

// A regex literal without the g or y flag: its test keeps no lastIndex between calls
const statelessRegex = pipe(get("regex.flags"), and(isString, not(or(callProp("includes", "g"), callProp("includes", "y")))));

const readingCall = and(
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.computed")),
  or(
    and(pipe(get("callee.property.name"), stringMethods), pipe(get("callee.object"), simpleBody)),
    and(eq(get("callee.property.name"), "test"), pipe(get("callee.object"), statelessRegex)),
  ),
  pipe(get("arguments"), every(simpleBody)),
);

export const canCombine = (context) =>
  and(
    not(sensitiveBuiltin),
    not(
      and(
        eq(get("type"), "Identifier"),
        pipe(definition(context), eq(get("type"), "ImportBinding")),
      ),
    ),
    pipe(
      resolveCallback(context),
      or(
        not(Boolean),
        and(
          eq(get("type"), "ArrowFunctionExpression"),
          not(get("async")),
          not(usesExtraArgs),
          pipe(get("body"), simpleBody),
        ),
        and(
          eq(get("type"), "CallExpression"),
          pipe(get("callee.name"), isIn(["get", "eq", "lt", "lte", "gt", "gte"])),
        ),
        and(
          eq(get("type"), "CallExpression"),
          eq(get("callee.name"), "callProp"),
          pipe(get("arguments.0.value"), stringMethods),
        ),
      ),
    ),
  );

// An object, a list or a text made of values that are only read, such as { [names[0]]: key, value }
const builtBody = (node) =>
  pipe(node,
    or(
      simpleBody,
      and(
        eq(get("type"), "MemberExpression"),
        pipe(get("object"), builtBody),
        or(not(get("computed")), pipe(get("property"), simpleBody)),
      ),
      and(eq(get("type"), "ObjectExpression"), pipe(get("properties"), every(builtProperty))),
      and(eq(get("type"), "ArrayExpression"), pipe(get("elements"), every(and(Boolean, builtBody)))),
      and(eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), every(builtBody))),
    ),
  );

const builtProperty = and(
  eq(get("type"), "Property"),
  pipe(get("value"), builtBody),
  or(not(get("computed")), pipe(get("key"), builtBody)),
);

const isArrow = and(eq(get("type"), "ArrowFunctionExpression"), not(get("async")));

// A callback that only builds a value from the item: it can run just before the next one.
export const buildsValue = (context) =>
  or(
    canCombine(context),
    and(isArrow, not(usesExtraArgs), pipe(get("body"), builtBody)),
  );

// An inline callback of the item and its index, which map keeps. The collection is another one after map.
export const usesItemAndIndex = and(
  isArrow,
  pipe(get("params.length"), isIn([1, 2])),
  not(pipe(get("params"), some(eq(get("type"), "RestElement")))),
);
