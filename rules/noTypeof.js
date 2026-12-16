export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow typeof checks; use Rubico type predicates (isString, isFunction, isObject, etc.)",
    },
    schema: [],
  },
  create: (context) => ({
    'UnaryExpression[operator="typeof"]': (node) =>
      context.report({
        node,
        message: "Avoid typeof; use type predicates from rubico/x (isString, isFunction, isObject, etc.).",
      }),
  }),
};
