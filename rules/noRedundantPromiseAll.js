import { and, at, eq, first, forEach, get, isIn, last, map, not, or, pipe, slice, switchCase, tap } from "riocuru";
import { combinatorName, definition, isPipe, pipeStages } from "./bindings.js";
import { reportWith } from "./report.js";

const mapped = (context) => and(
  eq(get("type"), "CallExpression"),
  pipe(get("callee"), combinatorName(context), isIn(["map", "map.series", "map.pool"])),
);

const promiseAll = (context) => and(
  eq(get("type"), "MemberExpression"),
  not(get("computed")),
  eq(get("property.name"), "all"),
  eq(get("object.type"), "Identifier"),
  eq(get("object.name"), "Promise"),
  pipe(get("object"), not(definition(context))),
);

// Match a single return without dropping any other work in the callback.
const result = switchCase(
  and(eq(get("body.body.length"), 1), eq(get("body.body.0.type"), "ReturnStatement")),
  get("body.body.0.argument"),
  get("body"),
);

const forwardsToAll = (context) => and(
  eq(get("type"), "ArrowFunctionExpression"),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  pipe(result, and(
    eq(get("type"), "CallExpression"),
    pipe(get("callee"), promiseAll(context)),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.type"), "Identifier"),
  )),
  eq(get("params.0.name"), pipe(result, get("arguments.0.name"))),
);

const adjacentPairs = (stages) =>
  pipe(stages, slice(1), map((stage, index) => [pipe(stages, at(index)), stage]));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Remove redundant Promise.all stages after riocuru map" },
    schema: [],
    messages: {
      redundant: "Remove this Promise.all stage. Riocuru map already resolves mapper promises before the next stage.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(isPipe(context), pipe(
      pipeStages,
      adjacentPairs,
      forEach(tap.if(
        and(pipe(first, mapped(context)), pipe(last, or(promiseAll(context), forwardsToAll(context)))),
        pipe(last, reportWith(context)({ messageId: "redundant" })),
      )),
    )),
  }),
};
