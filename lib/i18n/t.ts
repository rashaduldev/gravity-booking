import type { Dictionary, DictionaryNode, DictionaryValue } from "./dictionary";

type Vars = Record<string, string | number>;

function lookup(node: DictionaryValue, path: string[]): DictionaryValue | undefined {
  let current: DictionaryValue | undefined = node;
  for (const key of path) {
    if (current === null || typeof current !== "object" || Array.isArray(current)) return undefined;
    current = (current as DictionaryNode)[key];
    if (current === undefined) return undefined;
  }
  return current;
}

function interpolate(s: string, vars?: Vars): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, key) => {
    const v = vars[key];
    return v === undefined ? `{${key}}` : String(v);
  });
}

/**
 * Dot-path lookup: t(dict, "home.hero.title"). Returns the key itself when
 * the path is missing — visible in dev, harmless in production.
 */
export function t(dict: Dictionary, path: string, vars?: Vars): string {
  const segments = path.split(".");
  const found = lookup(dict as unknown as DictionaryValue, segments);
  if (typeof found === "string") return interpolate(found, vars);
  if (typeof found === "number" || typeof found === "boolean") return String(found);
  return path;
}

/** Returns an array/object value at the given path; useful for lists. */
export function tValue<T = DictionaryValue>(dict: Dictionary, path: string): T | undefined {
  const segments = path.split(".");
  return lookup(dict as unknown as DictionaryValue, segments) as T | undefined;
}

export function tList(dict: Dictionary, path: string): DictionaryNode[] {
  const v = tValue<DictionaryValue>(dict, path);
  if (Array.isArray(v)) return v.filter((x): x is DictionaryNode => typeof x === "object" && x !== null && !Array.isArray(x));
  return [];
}
