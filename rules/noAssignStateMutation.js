import { reportTo } from "./report.js";
import { and, eq, get, pipe, tap } from "riocuru";
import { calls, definition } from "./bindings.js";

// The function is a resolver: assign({ start: (state) => ... })
const isAssignResolver = (context) => and(
  eq(get("parent.type"), "Property"),
  eq(get("parent.parent.type"), "ObjectExpression"),
  eq(get("parent.parent.parent.type"), "CallExpression"),
  pipe(get("parent.parent.parent"), calls(context)("assign")),
);

// state.token, where state is the input of the resolver. A deeper write, state.session.token,
// changes an object which the copies share.
const isResolverInput = (context) => and(
  eq(get("type"), "MemberExpression"),
  eq(get("object.type"), "Identifier"),
  pipe(
    get("object"),
    definition(context),
    and(
      eq(get("type"), "Parameter"),
      ({ name, node }) => eq(name, node.params[0])(),
      pipe(get("node"), isAssignResolver(context)),
    ),
  ),
);

const reportWrite = (context) => (field) =>
  tap.if(pipe(get(field), isResolverInput(context)), pipe((node) => ({ node, messageId: "copy" }), reportTo(context)),
  );

export default {
  meta: {
    type: "problem",
    docs: { description: "Disallow writing to the input of an assign resolver: each assign returns a copy" },
    schema: [],
    messages: {
      copy: "assign copies its input, so other stages may not see this write. Keep what changes in one nested object, such as session, and write to its fields.",
    },
  },
  create: (context) => ({
    AssignmentExpression: reportWrite(context)("left"),
    UpdateExpression: reportWrite(context)("argument"),
    "UnaryExpression[operator='delete']": reportWrite(context)("argument"),
  }),
};
