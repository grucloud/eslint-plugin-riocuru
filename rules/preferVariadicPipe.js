import rubico from "rubico";
import { calls, isPipeFunction, isPipe, stageArray } from "./bindings.js";

const { and, eq, every, get, gt, not, or, pipe, tap } = rubico;

const explicitStages = and([
  gt(get("elements.length"), 0),
  pipe(get("elements"), every(and([Boolean, not(eq(get("type"), "SpreadElement"))]))),
]);

const isPipeArray = (context) =>
  and([
    isPipe(context),
    pipe(stageArray, explicitStages),
    or([
      eq(get("arguments.length"), 1),
      and([
        eq(get("arguments.length"), 2),
        not(eq(get("arguments.0.type"), "SpreadElement")),
        not(pipe(get("arguments.0"), isPipeFunction(context))),
      ]),
    ]),
  ]);

// riocuru's and and or take their tests as arguments: an array throws when the stage is built
const isTestArray = (context) =>
  and([
    or([calls(context)("and"), calls(context)("or")]),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.type"), "ArrayExpression"),
  ]);

const testsReport = (node) => ({
  node: node.arguments[0],
  messageId: "tests",
  data: { name: node.callee.name ?? node.callee.property.name },
});

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer variadic riocuru pipe stages over a literal stage array, and pass the tests of and and or as arguments",
    },
    schema: [],
    messages: {
      variadic: "Pass the stages directly to pipe without the surrounding array.",
      tests:
        "Pass the tests directly to {{name}} without the surrounding array: riocuru's {{name}} throws on an array.",
    },
  },
  create: (context) => ({
    CallExpression: pipe([
      tap.if(isPipeArray(context), (node) =>
        context.report({ node: stageArray(node), messageId: "variadic" }),
      ),
      tap.if(isTestArray(context), pipe([testsReport, (report) => context.report(report)])),
    ]),
  }),
};
