/** Reads "Item total: $39.98" as 3998. Whole cents avoid rounding errors when prices are added. */
export function toCents(label: string): number {
  const match = /\$(\d+)\.(\d{2})/.exec(label);
  if (!match) throw new Error(`No price found in "${label}"`);
  return Number(match[1]) * 100 + Number(match[2]);
}
