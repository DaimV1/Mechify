function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/\b(din|iso)(?=\d)/g, "$1 ")
    .replace(/(^|\s)\.?ste?p\b/g, "$1step")
    .trim();
}

export function matchesCad(query: string, ...fields: string[]) {
  const content = normalize(fields.join(" "));
  return normalize(query)
    .split(/\s+/)
    .every((term) => content.includes(term));
}
