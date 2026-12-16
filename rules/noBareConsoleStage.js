import { definition, isPipe } from "./bindings.js";
import rubico from "rubico";

const { and, eq, forEach, get, not, or, pipe, switchCase, tap } = rubico;

const consoleMethod = (node) => node.body?.callee ?? node;

const isBareConsole = (context) =>
  and([
    Boolean,
    or([
      eq(get("type"), "MemberExpression"),
      and([eq(get("type"), "ArrowFunctionExpression"), eq(get("body.type"), "CallExpression")]),
    ]),
    pipe([
      consoleMethod,
      and([
        eq(get("type"), "MemberExpression"),
        not(get("computed")),
        eq(get("object.type"), "Identifier"),
        eq(get("object.name"), "console"),
        not(pipe([get("object"), definition(context)])),
        eq(get("property.type"), "Identifier"),
      ]),
    ]),
  ]);

const isPipeArrayCall = (context) =>
  and([
    isPipe(context),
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
        "Disallow bare console.*(...) stages inside pipe([...]) stages; wrap side effects in tap(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipeArrayCall(context),
      pipe([
        switchCase([
          eq(get("arguments.length"), 1),
          get("arguments.0.elements"),
          get("arguments.1.elements"),
        ]),
        forEach(
          tap.if(isBareConsole(context), (stage) =>
            context.report({
              node: stage,
              message:
                "Wrap console.{{method}}(...) in tap(...) so the pipeline value passes through and the side effect is explicit.",
              data: { method: consoleMethod(stage).property.name },
            }),
          ),
        ),
      ]),
    ),
  }),
};
