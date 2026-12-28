import { reportTo } from "./report.js";
import { definition, isPipe, pipeStages } from "./bindings.js";
import { and, eq, forEach, get, identity, not, or, pipe, tap } from "riocuru";

const consoleMethod = get("body.callee", identity);

const isBareConsole = (context) =>
  and(
    Boolean,
    or(
      eq(get("type"), "MemberExpression"),
      and(eq(get("type"), "ArrowFunctionExpression"), eq(get("body.type"), "CallExpression")),
    ),
    pipe(
      consoleMethod,
      and(
        eq(get("type"), "MemberExpression"),
        not(get("computed")),
        eq(get("object.type"), "Identifier"),
        eq(get("object.name"), "console"),
        not(pipe(get("object"), definition(context))),
        eq(get("property.type"), "Identifier"),
      ),
    ),
  );

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow bare console.*(...) stages inside pipe(...) stages; wrap side effects in tap(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipe(context),
      pipe(
        pipeStages,
        forEach(
          tap.if(isBareConsole(context), pipe((stage) => ({
              node: stage,
              message:
                "Wrap console.{{method}}(...) in tap(...) so the pipeline value passes through and the side effect is explicit.",
              data: { method: consoleMethod(stage).property.name },
            }), reportTo(context)),
          ),
        ),
      ),
    ),
  }),
};
