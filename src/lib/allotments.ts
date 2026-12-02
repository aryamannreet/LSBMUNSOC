/**
 * Portfolios live inside `committee_portfolios.portfolios` (a JSON array) and
 * have no row id of their own. A portfolio id is therefore the pair
 * `<committeeId>:<portfolio name>`. Committee ids are UUIDs (no colon), so the
 * name is everything after the first colon.
 */
export function portfolioKey(committeeId: string, portfolioName: string): string {
  return `${committeeId}:${portfolioName}`;
}

export function parsePortfolioKey(
  key: string,
): { committeeId: string; portfolioName: string } | null {
  const i = key.indexOf(":");
  if (i <= 0 || i === key.length - 1) return null;
  return { committeeId: key.slice(0, i), portfolioName: key.slice(i + 1) };
}
