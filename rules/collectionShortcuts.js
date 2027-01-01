import { and, eq, get, not, pipe, tap } from "riocuru";
import { calls, combinatorName } from "./bindings.js";
import { oneArgument } from "./collectionPatterns.js";
import { counted } from "./filteredCounts.js";
import { reportWith } from "./report.js";

export const unaryStage = (context) => (name) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  oneArgument,
  calls(context)(name),
);

const shortcut = ({ outer, inner, replacement, match }) => ({
  meta: {
    type: "suggestion",
    docs: { description: `Prefer ${replacement} over ${outer}(${inner})` },
    schema: [],
    messages: { prefer: `Use ${replacement} from riocuru in place of ${outer}(${inner}).` },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(
      and(unaryStage(context)(outer), match(context)),
      reportWith(context)({ messageId: "prefer" }),
    ),
  }),
});

const argument = (context) => (name) => pipe(get("arguments.0"), unaryStage(context)(name));

export const preferNone = shortcut({
  outer: "not", inner: "some(test)", replacement: "none(test)",
  match: (context) => argument(context)("some"),
});

export const preferExcludes = shortcut({
  outer: "not", inner: "includes(item)", replacement: "excludes(item)",
  match: (context) => argument(context)("includes"),
});

export const preferDifference = shortcut({
  outer: "filterOut", inner: "isIn(items)", replacement: "difference(items)",
  match: (context) => argument(context)("isIn"),
});

export const preferIntersection = shortcut({
  outer: "filter", inner: "isIn(items)", replacement: "intersection(items)",
  match: (context) => and(argument(context)("isIn"), not(counted(context))),
});

export const preferIsNotEmpty = shortcut({
  outer: "not", inner: "isEmpty", replacement: "isNotEmpty",
  match: (context) => and(
    pipe(get("arguments.0"), combinatorName(context), eq("isEmpty")),
    not(pipe(get("parent"), unaryStage(context)("filter"))),
  ),
});
