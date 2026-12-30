export function toggleValue<Value>(values: Value[], toggledValue: Value): Value[] {
  return values.includes(toggledValue)
    ? values.filter((value) => value !== toggledValue)
    : [...values, toggledValue];
}
