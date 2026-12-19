import { and, callProp, eq, get, identity, isString, map, not, pipe, size, switchCase, uniq } from "riocuru";

export const keyName = switchCase(
  eq(get("type"), "Identifier"), get("name"),
  pipe(get("value"), isString), get("value"),
  () => undefined,
);
// pick and set read a key holding . or [ as a nested path.
export const plainKey = and(isString, Boolean, not(callProp("includes", ".")), not(callProp("includes", "[")), not(callProp("includes", "]")));

export const plainField = and(
  eq(get("type"), "Property"),
  eq(get("kind"), "init"),
  not(get("computed")),
  not(get("method")),
  pipe(get("key"), keyName, plainKey),
  not(eq(get("key.name"), "__proto__")),
  not(eq(get("key.value"), "__proto__")),
);

export const uniqueNames = (keys) => pipe(keys, uniq, size, eq(identity, keys.length));
export const distinctKeys = pipe(map(pipe(get("key"), keyName)), uniqueNames);
