import { all, and, eq, find, first, forEach, get, isIn, isNil, join, last, map, not, pipe, some, switchCase, tap, none } from "riocuru";
import { adjacentPairs, calls, combinatorName, comparisons, isPipe, pipeStages } from "./bindings.js";
import { comparesZero, lengthComparison, pipelineComparison } from "./countSelectors.js";
import { filterStage, nativeCount } from "./filteredCounts.js";
import { reportTo, reportWith } from "./report.js";

const isSize = (context) => pipe(combinatorName(context), eq("size"));

// prefer-is-empty reports a count compared with zero.
const testsEmptiness = pipe(
  get("parent.parent"),
  switchCase(
    eq(get("type"), "UnaryExpression"),
    eq(get("operator"), "!"),
    eq(get("type"), "BinaryExpression"),
    pipe(lengthComparison, not(isNil)),
    false,
  ),
);

// A function operand reads the filtered items, which count does not keep.
const readsInput = pipe(get("type"), isIn(["ArrowFunctionExpression", "CallExpression", "FunctionExpression"]));

// eq(size, 1): a comparison of the size with a value other than zero
const comparesSize = (context) => and(
  eq(get("type"), "CallExpression"),
  eq(get("arguments.length"), 2),
  pipe(get("callee"), combinatorName(context), comparisons),
  pipe(get("arguments"), and(some(isSize(context)), none(readsInput))),
  not(comparesZero(context)),
);

// filter(isPaid), eq(size, 1) becomes count(isPaid), eq(1).
// A single operand of gt, gte, lt and lte is the left one: they keep two, gt(count(isPaid), 1).
const comparisonStage = (context) => ({ counted, name, comparison }) => pipe(
  comparison,
  switchCase(
    calls(context)("eq"),
    pipe(
      get("arguments"),
      find(not(isSize(context))),
      (operand) => `${counted}, ${name}(${context.sourceCode.getText(operand)})`,
    ),
    pipe(
      get("arguments"),
      map(switchCase(isSize(context), () => counted, (node) => context.sourceCode.getText(node))),
      join(", "),
      (operands) => `${name}(${operands})`,
    ),
  ),
);

const reportComparison = (context) => pipe(
  all({
    node: first,
    stage: pipe(
      all({
        comparison: last,
        counted: ([filter]) => `count(${context.sourceCode.getText(filter.arguments[0])})`,
        name: ([, comparison]) => context.sourceCode.getText(comparison.callee),
      }),
      comparisonStage(context),
    ),
  }),
  ({ node, stage }) => ({ node, messageId: "compare", data: { stage } }),
  reportTo(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Count matches without allocating a filtered array" },
    schema: [],
    messages: {
      prefer: "Use count(predicate) from riocuru for a count of matching items. Async predicates run in order.",
      compare: "Use {{stage}}, with count from riocuru, to compare a count of matching items. Async predicates run in order.",
    },
  },
  create: (context) => ({
    "CallExpression:exit": tap.if(
      and(nativeCount, not(get("arguments.0.async")), not(testsEmptiness)),
      reportWith(context)({ messageId: "prefer" }),
    ),
    CallExpression: tap.if(isPipe(context), pipe(
      pipeStages,
      adjacentPairs,
      forEach(tap.if(
        pipe(first, filterStage(context)),
        switchCase(
          pipe(last, and(isSize(context), pipe(pipelineComparison(context), isNil))),
          pipe(first, reportWith(context)({ messageId: "prefer" })),
          pipe(last, comparesSize(context)),
          reportComparison(context),
          undefined,
        ),
      )),
    )),
  }),
};
