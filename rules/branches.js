import { eq, filter, forEach, get, gte, identity, isIn, not, or, pipe, size, some, switchCase, tap } from "riocuru";
import { combinatorName } from "./bindings.js";

// The branches of switchCase(p1, f1, p2, f2, fallback): the odd arguments and the last one.
// A spread argument hides the positions.
const switchBranches = pipe(get("arguments"), (args) =>
  pipe(args, filter((argument, index) => pipe(index, or((odd) => odd % 2, eq(identity, size(args) - 1))))),
);

// The branch of when(p, f) and unless(p, f): the second argument only.
const conditionalBranch = pipe(
  get("arguments"),
  switchCase(gte(size, 2), (args) => [args[1]], () => []),
);

const branchesFor = (name) => switchCase(eq(name, "switchCase"), switchBranches, conditionalBranch);
const supported = isIn(["switchCase", "when", "unless"]);
const hasSpread = pipe(get("arguments"), some(eq(get("type"), "SpreadElement")));

export const visitBranches = (context) => (visitor) => tap.if(
  not(hasSpread),
  (node) => pipe(
    node,
    get("callee"),
    combinatorName(context),
    tap.if(supported, (name) => pipe(node, branchesFor(name), forEach(visitor(name)))),
  ),
);
