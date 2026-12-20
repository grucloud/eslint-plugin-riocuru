import { and, eq, get, isIn, not, or, pipe } from "riocuru";
import { isEagerPipe, isPipe } from "./bindings.js";
import { hasRefInRange } from "./stageReferences.js";

const identifier = eq(get("type"), "Identifier");

const input = (names) => and(identifier, pipe(get("name"), isIn(names)));

export const selector = (names) => or(
  input(names),
  and(
    eq(get("type"), "MemberExpression"),
    not(get("computed")),
    eq(get("property.type"), "Identifier"),
    pipe(get("object"), (object) => selector(names)(object)),
  ),
);

// A lazy resolver cannot close over bindings removed with the projection arrow.
const independentStages = ({ context, arrow }) => (call) =>
  pipe(arrow,
    (node) => context.sourceCode.getDeclaredVariables(node),
    not(hasRefInRange([call.arguments[1].range[0], call.range[1]])),
  );

export const transform = ({ context, arrow, names }) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  pipe(get("arguments.0"), selector(names)),
  or(
    and(isEagerPipe(context), independentStages({ context, arrow })),
    and(
      eq(get("arguments.length"), 1),
      not(isPipe(context)),
      pipe(get("callee"), and(identifier, not(input(names)))),
    ),
  ),
);
