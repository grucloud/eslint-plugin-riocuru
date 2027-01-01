import { all, and, eq, get, identity, not, pipe, slice, switchCase, tap } from "riocuru";
import { calls, isEagerPipe, variableOf } from "./bindings.js";
import { reportTo } from "./report.js";

const identifier = eq(get("type"), "Identifier");
const nativeMethod = (name) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.computed")),
  not(get("callee.optional")),
  eq(get("callee.property.name"), name),
);

const sliceOne = and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.value"), 1),
);

// Only the leading stages have a known source. A preceding filter could change every index.
const pipeline = switchCase(
  eq(get("parent.type"), "ArrayExpression"),
  all({ call: get("parent.parent"), stages: get("parent.elements") }),
  all({ call: get("parent"), stages: pipe(get("parent.arguments", []), slice(1)) }),
);

const pipeSource = ({ context, adjacent }) => (node) => pipe(
  node,
  pipeline,
  switchCase(
    and(
      eq(get("call.type"), "CallExpression"),
      not(get("call.optional")),
      pipe(get("call"), isEagerPipe(context)),
      switchCase(
        () => adjacent,
        and(
          pipe(get("stages.0"), and(sliceOne, calls(context)("slice"))),
          eq(get("stages.1"), node),
        ),
        eq(get("stages.0"), node),
      ),
    ),
    get("call.arguments.0"),
    undefined,
  ),
);

const sourceOf = ({ context, adjacent }) => switchCase(
  calls(context)("map"), pipeSource({ context, adjacent }),
  nativeMethod("map"),
  pipe(get("callee.object"), switchCase(
    not(() => adjacent), identity,
    and(sliceOne, nativeMethod("slice")), get("callee.object"),
    undefined,
  )),
  undefined,
);

const pairArrow = and(
  not(get("async")),
  eq(get("params.length"), 2),
  pipe(get("params.0"), identifier),
  pipe(get("params.1"), identifier),
  eq(get("body.type"), "ArrayExpression"),
  eq(get("body.elements.length"), 2),
);

const sameBinding = (context) => (id) => and(
  identifier,
  eq(get("name"), id.name),
  eq(variableOf(context), variableOf(context)(id)),
);

const matches = ({ context, adjacent }) => ({ source, arrow, item, access }) => pipe(
  access,
  and(
    eq(get("type"), "MemberExpression"),
    get("computed"),
    not(get("optional")),
    () => pipe(item, sameBinding(context)(arrow.params[0])),
    pipe(get("property"), sameBinding(context)(arrow.params[1])),
    pipe(get("object"), and(
      identifier,
      not(sameBinding(context)(arrow.params[0])),
      not(sameBinding(context)(arrow.params[1])),
      eq(sameBinding(context)(source), adjacent),
    )),
  ),
);

const firstItem = get("arguments.0.body.elements.0");
const secondItem = get("arguments.0.body.elements.1");

const candidate = ({ context, adjacent }) => all({
  node: identity,
  source: sourceOf({ context, adjacent }),
  arrow: get("arguments.0"),
  item: switchCase(() => adjacent, secondItem, firstItem),
  access: switchCase(() => adjacent, firstItem, secondItem),
});

const matchPair = ({ context, adjacent }) => switchCase(
  and(
    not(get("optional")),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.type"), "ArrowFunctionExpression"),
    pipe(get("arguments.0"), pairArrow),
  ),
  pipe(
    candidate({ context, adjacent }),
    switchCase(
      and(pipe(get("source"), identifier), matches({ context, adjacent })),
      identity,
      undefined,
    ),
  ),
  undefined,
);

// The specific pairwise diagnostic replaces the generic chain advice.
export const nativePairwise = (context) => and(
  nativeMethod("map"),
  matchPair({ context, adjacent: true }),
);

export const pairVisitor = (adjacent) => (context) => ({
  "CallExpression[arguments.length=1][arguments.0.type=ArrowFunctionExpression]": pipe(
    matchPair({ context, adjacent }),
    tap.if(Boolean, pipe(
      ({ node, source, access }) => ({
        node,
        messageId: "prefer",
        data: { source: source.name, other: access.object.name },
      }),
      reportTo(context),
    )),
  ),
});
