export function invariant(value, message) {
  if (!value) {
    throw new Error(message);
  }
  return value;
}
