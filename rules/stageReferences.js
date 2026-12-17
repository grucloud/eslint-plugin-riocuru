import rubico from "rubico";
import identity from "rubico/x/identity.js";

const { and, eq, get, gte, lte, pipe, some, switchCase } = rubico;

// Whether a variable among variables is referenced in a range of the source
export const hasRefInRange = ([start, end]) =>
  some(
    pipe(
      get("references"),
      some(and([gte(get("identifier.range.0"), start), lte(get("identifier.range.1"), end)])),
    ),
  );

// Whether the stages of the pipe an arrow function returns, pipe(x, ...), close over a variable of the
// arrow, its parameter: a later stage reads it from the scope
export const hasStageReference = (context) => (node) =>
  pipe(node,
    (n) => context.sourceCode.getScope(n),
    get("variables"),
    hasRefInRange([node.body.arguments[1].range[0], node.body.range[1]]),
  );

// The declarator of the variable an arrow function, or a curried one, is assigned to: none without one
const findEnclosingDeclarator = (node) =>
  pipe(node,
    get("parent"),
    switchCase([
      eq(get("type"), "VariableDeclarator"),
      identity,
      eq(get("type"), "ArrowFunctionExpression"),
      findEnclosingDeclarator,
      () => undefined,
    ]),
  );

// Whether the stages of the pipe an arrow function returns call the function itself, by the name of its
// variable
export const isSelfRecursive = (context) => (node) =>
  pipe(node,
    findEnclosingDeclarator,
    switchCase([
      Boolean,
      pipe(
        (decl) => context.sourceCode.getDeclaredVariables(decl),
        hasRefInRange([node.body.arguments[1].range[0], node.body.range[1]]),
      ),
      () => false,
    ]),
  );
