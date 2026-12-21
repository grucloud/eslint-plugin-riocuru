import { and, callProp, eq, get, gt, isIn, not, pipe, tap } from "riocuru";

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

const shouldReport = and(
  gt(get("params.length"), 1),
  not(isCurriedOuter),
  not(isCallbackArg),
  not(isProxyTrap),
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
    ArrowFunctionExpression: tap.if(shouldReport, report(context)),
    FunctionExpression: tap.if(shouldReport, report(context)),
    FunctionDeclaration: tap.if(shouldReport, report(context)),
  }),
};
