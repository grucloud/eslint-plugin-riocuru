import { and, callProp, eq, every, filterOut, first, get, gt, identity, isEmpty, isIn, not, or, pipe, switchCase, tap } from "riocuru";
import { calls } from "./bindings.js";

const isCurriedOuter = pipe(get("body.type"), isIn(["ArrowFunctionExpression", "FunctionExpression"]));

const isCallbackArg = (node) => pipe(
  node,
  get("parent"),
  and(
    pipe(get("type"), isIn(["CallExpression", "NewExpression"])),
    pipe(get("arguments"), callProp("includes", node)),
  ),
);

const proxyTraps = isIn([
  "get",
  "set",
  "has",
  "deleteProperty",
  "defineProperty",
  "getOwnPropertyDescriptor",
  "setPrototypeOf",
  "apply",
  "construct",
]);

const isProxyTrap = and(
  eq(get("params.0.type"), "Identifier"),
  eq(get("params.0.name"), "target"),
  eq(get("parent.type"), "Property"),
  not(get("parent.computed")),
  pipe(get("parent.key.name"), proxyTraps),
);

const argumentAt = (index) => (id) => Object.is(id.parent.arguments[index], id);

const isFold = (context) => or(calls(context)("reduce"), calls(context)("reduceRight"), calls(context)("scan"));

// reduce(addLine, []) and tryCatch(read, recover): riocuru passes two arguments
const isTwoArgumentCallback = (context) => and(
  eq(get("parent.type"), "CallExpression"),
  or(
    and(pipe(get("parent"), isFold(context)), argumentAt(0)),
    and(pipe(get("parent"), calls(context)("tryCatch")), argumentAt(1)),
  ),
);

// The declaration which names the function: none for a function inside another one
const declarationOf = switchCase(
  eq(get("type"), "FunctionDeclaration"),
  identity,
  eq(get("parent.type"), "VariableDeclarator"),
  get("parent"),
  undefined,
);

const isExported = or(
  pipe(get("parent.type"), isIn(["ExportNamedDeclaration", "ExportDefaultDeclaration"])),
  eq(get("parent.parent.type"), "ExportNamedDeclaration"),
);

const usesOf = (context) => pipe(
  (declaration) => context.sourceCode.getDeclaredVariables(declaration),
  first,
  get("references"),
  filterOut(get("init")),
);

// A function with a name, which is only a callback
const isNamedCallback = (context) => pipe(
  declarationOf,
  and(
    Boolean,
    not(isExported),
    pipe(usesOf(context), and(not(isEmpty), every(pipe(get("identifier"), isTwoArgumentCallback(context))))),
  ),
);

const shouldReport = (context) => and(
  gt(get("params.length"), 1),
  not(isCurriedOuter),
  not(isCallbackArg),
  not(isProxyTrap),
  not(isNamedCallback(context)),
);

const report = (context) => (node) => context.report({ node, messageId: "multipleParams" });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Avoid functions with multiple positional parameters; take a single options object instead",
    },
    schema: [],
    messages: {
      multipleParams: "Take a single options object instead of multiple positional parameters.",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(shouldReport(context), report(context)),
    FunctionExpression: tap.if(shouldReport(context), report(context)),
    FunctionDeclaration: tap.if(shouldReport(context), report(context)),
  }),
};
