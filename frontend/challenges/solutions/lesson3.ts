// Answers for lesson 3.

export function formatPeriod(days: number): string {
  if (days < 1) return `${(days * 24).toFixed(1)} hours`;
  if (days < 100) return `${days.toFixed(1)} days`;
  if (days < 3650) return `${Math.round(days).toLocaleString("en-US")} days`;
  return `${(days / 365.25).toFixed(0)} years`;
}

export function planetsByStar(starIds: number[], names: string[]): Map<number, string[]> {
  const map = new Map<number, string[]>();
  for (let i = 0; i < starIds.length; i++) {
    const list = map.get(starIds[i]) ?? [];
    list.push(names[i]);
    map.set(starIds[i], list);
  }
  return map;
}

export function rowsWithPlanets(ids: number[], hasPlanets: (id: number) => boolean): number[] {
  const rows: number[] = [];
  ids.forEach((id, row) => {
    if (hasPlanets(id)) rows.push(row);
  });
  return rows;
}
