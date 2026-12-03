export function assert(condition, context, message) {
  if (!condition) throw new Error(`${context} — ${message}`);
}

export function record(value, keys, ctx) {
  assert(value && typeof value === "object" && !Array.isArray(value), ctx, "expected an object");
  assert(Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key)), ctx,
    `expected fields ${keys.join(", ")}`);
}

export function string(value, ctx, required = true, max = 16000) {
  assert(typeof value === "string" && value.length <= max && (!required || value.trim()), ctx,
    `expected ${required ? "non-empty " : ""}text of at most ${max} characters`);
}

export function choice(value, choices, ctx) {
  assert(choices.includes(value), ctx, `expected one of ${choices.join(", ")}`);
}

export function id(value, ctx) {
  assert(typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value), ctx, "expected a stable lowercase ID");
}

export function date(value, ctx) {
  assert(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value), ctx, "expected YYYY-MM-DD");
  const parsed = new Date(`${value}T00:00:00Z`);
  assert(Number.isFinite(+parsed) && parsed.toISOString().startsWith(value), ctx, "invalid calendar date");
}

export function items(list, key, ctx, validate) {
  assert(Array.isArray(list), ctx, "expected an array");
  const seen = new Set();
  for (const [index, value] of list.entries()) {
    const itemContext = `${ctx}[${index}]`;
    validate(value, itemContext);
    assert(!seen.has(value[key]), itemContext, `duplicate ${key} ${value[key]}`);
    seen.add(value[key]);
  }
}

export function equalJSON(left, right) {
  if (left === right) return true;
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  return Object.keys(left).length === Object.keys(right).length &&
    Object.keys(left).every(key => Object.hasOwn(right, key) && equalJSON(left[key], right[key]));
}
