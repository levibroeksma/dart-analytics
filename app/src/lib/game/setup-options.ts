/** Toggle options from a `value: label` map, in the order written (whole numbers ascending). */
export const choices = (labels: Readonly<Record<string, string>>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/** The rules card's fixed values from a `label: value` map, in the order written. */
export const factRows = (values: Readonly<Record<string, string>>) =>
  Object.entries(values).map(([label, value]) => ({ label, value }));
