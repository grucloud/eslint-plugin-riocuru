import { all, and, eq, first, forEach, get, identity, isIn, last, not, or, pipe, switchCase, tap } from "riocuru";
import { adjacentPairs, calls, comparesInput, isPipe, pipeStages } from "./bindings.js";

const isZero = and(eq(get("type"), "Literal"), eq(get("value"), 0));
const isMinusOne = and(eq(get("type"), "UnaryExpression"), eq(get("operator"), "-"), eq(get("argument.value"), 1));

const findIndexStage = (context) => and(
  eq(get("type"), "CallExpression"),
  calls(context)("findIndex"),
  eq(get("arguments.length"), 1),
);

const nativeFindIndex = (context) => and(
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.computed")),
  eq(get("callee.property.name"), "findIndex"),
  eq(get("arguments.length"), 1),
);

// The stage after findIndex(p) tells whether an item matches: some(p), or not(some(p))
const foundStage = (context) => or(
  comparesInput(context)({ name: "gte", bound: isZero }),
  comparesInput(context)({ name: "gt", bound: isMinusOne }),
  and(
    calls(context)("not"),
    eq(get("arguments.length"), 1),
    pipe(get("arguments.0"), comparesInput(context)({ name: "eq", bound: isMinusOne })),
  ),
);
const missingStage = (context) => or(
  comparesInput(context)({ name: "eq", bound: isMinusOne }),
  comparesInput(context)({ name: "lt", bound: isZero }),
);

// xs.findIndex(p) !== -1, >= 0 or > -1, and the opposites
const nativeFound = or(
  and(pipe(get("operator"), isIn(["!==", "!=", ">"])), pipe(get("right"), isMinusOne)),
  and(eq(get("operator"), ">="), pipe(get("right"), isZero)),
);
const nativeMissing = or(
  and(pipe(get("operator"), isIn(["===", "=="])), pipe(get("right"), isMinusOne)),
  and(eq(get("operator"), "<"), pipe(get("right"), isZero)),
);

const report = (context) => ({ node, messageId, predicate }) => context.report({
  node,
  messageId,
  data: { predicate: context.sourceCode.getText(predicate) },
});
const existence = ({ found, missing }) => switchCase(found, "some", missing, "notSome", undefined);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer riocuru findIndex or findLastIndex, and some for a findIndex compared with -1" },
    schema: [],
    messages: {
      prefer: "Use findIndex({{predicate}}) from riocuru.",
      last: "Use findLastIndex({{predicate}}) from riocuru.",
      some: "Use some({{predicate}}): comparing findIndex with -1 only tests for a match.",
      notSome: "Use not(some({{predicate}})): comparing findIndex with -1 only tests for a match.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        calls(context)("callProp"),
        eq(get("arguments.length"), 2),
        not(get("optional")),
        not(eq(get("arguments.1.type"), "SpreadElement")),
        pipe(get("arguments.0.value"), isIn(["findIndex", "findLastIndex"])),
      ),
      pipe(all({ node: identity, messageId: switchCase(eq(get("arguments.0.value"), "findLastIndex"), "last", "prefer"), predicate: get("arguments.1") }), report(context)),
    ),
    BinaryExpression: tap.if(
      and(
        pipe(get("left"), nativeFindIndex(context)),
        existence({ found: nativeFound, missing: nativeMissing }),
      ),
      pipe(
        all({
          node: identity,
          messageId: existence({ found: nativeFound, missing: nativeMissing }),
          predicate: get("left.arguments.0"),
        }),
        report(context),
      ),
    ),
    "CallExpression:exit": tap.if(isPipe(context), pipe(
      pipeStages,
      adjacentPairs,
      forEach(tap.if(
        ([previous, stage]) => pipe(previous, and(
          findIndexStage(context),
          () => existence({ found: foundStage(context), missing: missingStage(context) })(stage),
        )),
        pipe(
          all({
            node: first,
            messageId: pipe(last, existence({ found: foundStage(context), missing: missingStage(context) })),
            predicate: get("0.arguments.0"),
          }),
          report(context),
        ),
      )),
    )),
  }),
};
