import { and, eq, every, filter, get, gt, isIn, not, or, pipe, size } from "riocuru";
import { combinatorName } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";

export const identifier = eq(get("type"), "Identifier");

export const forwardsInput = (name) => pipe(
  get("arguments"),
  and(
    every(or(identifier, eq(get("type"), "Literal"))),
    pipe(filter(and(identifier, eq(get("name"), name))), size, eq(1)),
  ),
);

export const callsNamedFunction = (context) => and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("body.type"), "CallExpression"),
  not(get("body.optional")),
  eq(get("body.callee.type"), "Identifier"),
  pipe(get("body.callee"), combinatorName(context), not(isIn(COMBINATORS))),
);

export const namedCall = (context) => and(
  callsNamedFunction(context),
  gt(get("body.arguments.length"), 1),
);

export const positionalCall = (context) => and(
  namedCall(context),
  eq(get("params.0.type"), "Identifier"),
  not((arrow) => Object.is(arrow.body.callee.name, arrow.params[0].name)),
);
