// Builds "?search=sam&page=2" from a filters object.
// Empty values are left out because the API rejects an empty search/name.
export function buildQuery(filters) {
  const params = new URLSearchParams();
  for (const key in filters) {
    if (filters[key] !== "" && filters[key] !== undefined && filters[key] !== null) {
      params.set(key, filters[key]);
    }
  }
  const query = params.toString();
  return query ? "?" + query : "";
}
