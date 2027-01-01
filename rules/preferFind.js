import { all, and, eq, first, forEach, get, identity, isIn, last, not, or, pipe, switchCase, tap } from "riocuru";
import { adjacentPairs, calls, combinatorName, isPipe, pipeStages } from "./bindings.js";
import { method, oneArgument } from "./collectionPatterns.js";
import { reportTo } from "./report.js";

const filterStage = (context) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  oneArgument,
  calls(context)("filter"),
);

const nativeFilter = and(method("filter"), oneArgument);
const negativeOne = and(eq(get("operator"), "-"), eq(get("argument.value"), 1));

export const filteredAt = and(
  method("at"),
  oneArgument,
  or(eq(get("arguments.0.value"), 0), pipe(get("arguments.0"), negativeOne)),
  pipe(get("callee.object"), nativeFilter),
);

const filteredFirst = and(
  eq(get("type"), "MemberExpression"),
  get("computed"),
  not(get("optional")),
  eq(get("property.value"), 0),
  pipe(get("object"), nativeFilter),
);

const report = (context) => pipe(
  ({ node, predicate, backwards }) => ({
    node,
    messageId: pipe(backwards, switchCase(Boolean, "last", "prefer")),
    data: { predicate: context.sourceCode.getText(predicate) },
  }),
  reportTo(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer find or findLast for the first or last matching item" },
    schema: [],
    messages: {
      prefer: "Use find({{predicate}}) from riocuru: it stops at the first match.",
      last: "Use findLast({{predicate}}) from riocuru. It tests from right to left and stops at the first match.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        eq(get("arguments.length"), 2),
        pipe(get("arguments.0.value"), isIn(["find", "findLast"])),
        not(get("optional")),
        not(eq(get("arguments.1.type"), "SpreadElement")),
        calls(context)("callProp"),
      ),
      pipe(
        all({ node: identity, predicate: get("arguments.1"), backwards: eq(get("arguments.0.value"), "findLast") }),
        report(context),
      ),
    ),
    "CallExpression, MemberExpression": tap.if(
      or(filteredFirst, filteredAt),
      pipe(
        all({
          node: identity,
          predicate: switchCase(filteredFirst, get("object.arguments.0"), get("callee.object.arguments.0")),
          backwards: pipe(get("arguments.0"), negativeOne),
        }),
        report(context),
      ),
    ),
    "CallExpression:exit": tap.if(isPipe(context), pipe(
      pipeStages,
      adjacentPairs,
      forEach(tap.if(
        and(
          pipe(first, filterStage(context)),
          pipe(last, combinatorName(context), isIn(["first", "last"])),
        ),
        pipe(
          all({
            node: first,
            predicate: get("0.arguments.0"),
            backwards: pipe(last, combinatorName(context), eq("last")),
          }),
          report(context),
        ),
      )),
    )),
  }),
};
