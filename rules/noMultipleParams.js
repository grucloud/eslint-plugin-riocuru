import { and, callProp, get, gt, isIn, not, pipe, tap } from "riocuru";

const isCurriedOuter = pipe(get("body.type"), isIn(["ArrowFunctionExpression", "FunctionExpression"]));

const isCallbackArg = (node) => pipe(
  node,
  get("parent"),
  and(
    pipe(get("type"), isIn(["CallExpression", "NewExpression"])),
    pipe(get("arguments"), callProp("includes", node)),
  ),
);

const shouldReport = and(
  gt(get("params.length"), 1),
  not(isCurriedOuter),
  not(isCallbackArg),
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
