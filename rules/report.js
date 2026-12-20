import { pipe } from "riocuru";

export const reportTo = (context) => (descriptor) => context.report(descriptor);

export const reportWith = (context) => (details) =>
  pipe((node) => ({ node, ...details }), reportTo(context));
