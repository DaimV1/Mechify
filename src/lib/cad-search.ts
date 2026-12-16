export function matchesCad(query: string, ...fields: string[]) {
  const content = fields.join(" ").toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(term => content.includes(term));
}
