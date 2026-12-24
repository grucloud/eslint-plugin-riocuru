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

// x => f(x, y): a unary arrow around a named function that takes several arguments
export const namedCall = (context) => and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("body.type"), "CallExpression"),
  not(get("body.optional")),
  gt(get("body.arguments.length"), 1),
  eq(get("body.callee.type"), "Identifier"),
  pipe(get("body.callee"), combinatorName(context), not(isIn(COMBINATORS))),
);

export const positionalCall = (context) => and(
  namedCall(context),
  eq(get("params.0.type"), "Identifier"),
  not((arrow) => Object.is(arrow.body.callee.name, arrow.params[0].name)),
);
