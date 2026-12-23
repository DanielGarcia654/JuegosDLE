export type IconOp =
  | ['E', number, number, number, number, 1 | null]
  | ['P', [number, number][], 1 | null]
  | ['L', [number, number], [number, number], 1 | null, number];

export declare const ICONS: Record<string, { color: string; ops: IconOp[] }>;
export declare const ICONS_FROM: Record<string, string>;
