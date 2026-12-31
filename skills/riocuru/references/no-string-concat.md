# Use a template string instead of `+` (`riocuru/no-string-concat`)

A template string shows the text as it will be. With `+`, the reader puts the pieces, the quotes and the spaces together.

**Bad**

```js
(action) => ", operations." + action + ".token";
```

**Good**

```js
(action) => `, operations.${action}.token`;
```

**Bad**

```js
assert(isVersion(text), "Invalid version " + text);
```

**Good**

```js
assert(isVersion(text), `Invalid version ${text}`);
```

## With a prefix or a suffix only

When an arrow only adds a fixed string before or after its input, use a stage. [`riocuru/no-template-prepend-append`](no-template-prepend-append.md) reports it, and this rule does not.

**Bad**

```js
(digest) => "SHA256:" + digest;
```

**Good**

```js
prepend("SHA256:");
```

## What is not reported

- An addition without a string, which may be a sum: `a + b`, `count + 1`.
- A long text over several lines, made only of strings and templates: `"a long text " + "which goes on"`.
- A string with a backtick or `${`, which a template would have to escape: ``"`" + name + "`"``.

## Fix an existing project

ESLint has a rule which can rewrite the concatenations, `prefer-template`. Run it once, without keeping it: it also reports the prefixes and the suffixes.

```sh
npx eslint --rule 'prefer-template: error' --fix .
```

Review the changes. In `count + 1 + "px"`, the sum stays first: `` `${count + 1}px` ``.
