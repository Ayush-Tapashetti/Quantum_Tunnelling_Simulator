export interface CsvColumn {
  readonly name: string;
  readonly values: ArrayLike<number | null>;
}

const fmt = (v: number | null | undefined): string =>
  v === null || v === undefined || !Number.isFinite(v) ? '' : String(Number(v.toPrecision(10)));

/** Comma-separated values with a header row. Columns may differ in length; short ones are padded with blanks. */
export function toCsv(columns: readonly CsvColumn[]): string {
  const rows = Math.max(0, ...columns.map((c) => c.values.length));
  const lines = [columns.map((c) => c.name).join(',')];
  for (let i = 0; i < rows; i++) lines.push(columns.map((c) => fmt(c.values[i])).join(','));
  return lines.join('\n') + '\n';
}
