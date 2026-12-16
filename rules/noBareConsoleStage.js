import rubico from "rubico";

const { and, eq, forEach, get, not, or, pipe, switchCase, tap } = rubico;

const isBareConsoleArrow = and([
  Boolean,
  eq(get("type"), "ArrowFunctionExpression"),
  eq(get("body.type"), "CallExpression"),
  eq(get("body.callee.type"), "MemberExpression"),
  not(get("body.callee.computed")),
  eq(get("body.callee.object.type"), "Identifier"),
  eq(get("body.callee.object.name"), "console"),
  eq(get("body.callee.property.type"), "Identifier"),
]);

const isPipeArrayCall = and([
  eq(get("callee.type"), "Identifier"),
  eq(get("callee.name"), "pipe"),
  or([
    and([eq(get("arguments.length"), 1), eq(get("arguments.0.type"), "ArrayExpression")]),
    and([eq(get("arguments.length"), 2), eq(get("arguments.1.type"), "ArrayExpression")]),
  ]),
]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow bare console.*(...) arrows inside pipe([...]) stages; wrap side effects in tap(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipeArrayCall,
      pipe([
        switchCase([
          eq(get("arguments.length"), 1),
          get("arguments.0.elements"),
          get("arguments.1.elements"),
        ]),
        forEach(
          tap.if(isBareConsoleArrow, (stage) =>
            context.report({
              node: stage,
              message:
                "Wrap console.{{method}}(...) in tap(...) so the pipeline value passes through and the side effect is explicit.",
              data: { method: stage.body.callee.property.name },
            }),
          ),
        ),
      ]),
    ),
  }),
};
