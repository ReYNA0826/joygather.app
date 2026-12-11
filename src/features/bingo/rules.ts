/** Advisory only; bg_claim verifies called pictures and completed lines on the server. */
export const FREE_CELL = 12;
export const DECK_SIZE = 40;
export function hasLine(marks: readonly number[]): boolean {
  const set = new Set([...marks, FREE_CELL]);
  const lines: number[][] = [];
  for (let i = 0; i < 5; i++) {
    lines.push(Array.from({ length: 5 }, (_, j) => i * 5 + j));
    lines.push(Array.from({ length: 5 }, (_, j) => j * 5 + i));
  }
  lines.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return lines.some((line) => line.every((cell) => set.has(cell)));
}
