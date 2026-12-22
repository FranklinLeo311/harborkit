export type RowId = string | number;
export type ColumnType = 'text' | 'number' | 'date' | 'boolean' | 'select' | 'sparkline' | 'tags';
export type Option = string | { value: any; label: string };
export type Density = 'compact' | 'standard' | 'comfortable';

export interface CellContext<R = any> { value: any; text: string; row: R; id: RowId; column: Column<R> }
export interface EditorContext<R = any> {
  value: any; row: R; column: Column<R>; error?: string;
  setValue(value: any): void; commit(): void; cancel(): void;
}
export interface CellRule<R = any> { when(value: any, row: R): boolean; className?: string; style?: Record<string, string | number> }

export interface Column<R = any> {
  key: string;
  title?: string;
  description?: string;
  type?: ColumnType;
  width?: number; minWidth?: number; maxWidth?: number;
  /** Share of the spare horizontal space. */
  flex?: number;
  align?: 'start' | 'center' | 'end';
  /** Read a value. Defaults to `row[key]`. */
  value?(row: R): any;
  /** Return a NEW row with the value applied. Defaults to `{...row, [key]: value}`. */
  setValue?(row: R, value: any): R;
  format?(value: any, row: R): string;
  /** Turn typed or pasted text into a value. */
  parse?(text: string, row: R): any;
  /** Return a message to reject the value. */
  validate?(value: any, row: R): string | null | undefined;
  compare?(a: any, b: any): number;
  options?: Option[];
  editable?: boolean | ((row: R) => boolean);
  sortable?: boolean; filterable?: boolean; groupable?: boolean; resizable?: boolean;
  movable?: boolean; hideable?: boolean; pinnable?: boolean; exportable?: boolean;
  colSpan?(row: R): number;
  /** Visually merge equal neighbouring values. */
  mergeRows?: boolean;
  wrap?: boolean;
  render?(ctx: CellContext<R>): any;
  renderHeader?(column: Column<R>): any;
  editor?(ctx: EditorContext<R>): any;
  rules?: CellRule<R>[];
  /** Show values as status badges, e.g. `{ Paid: 'good' }`. Values not listed are neutral. */
  tones?: Record<string, 'neutral' | 'info' | 'good' | 'warn' | 'bad'>;
  dataBar?: boolean | { min?: number; max?: number; color?: string };
  /** Two or three CSS colours, low to high. */
  colorScale?: string[];
  /** Highlight briefly when the value changes. */
  flash?: boolean;
  sparkline?: 'line' | 'bar' | 'area';
  className?: string;
  /** Set by the grid on generated columns. */
  generated?: 'group' | 'pivot' | 'utility' | 'list';
}
export interface ColumnGroup { title: string; children: (string | ColumnGroup)[] }

export interface SortItem { key: string; desc?: boolean }
export interface FilterRule { key: string; op: FilterOp; value?: any; id?: string }
export interface FilterGroup { join: 'and' | 'or'; rules: (FilterRule | FilterGroup)[]; id?: string }
export type FilterOp =
  | 'contains' | 'notContains' | 'equals' | 'notEquals' | 'startsWith' | 'endsWith' | 'matches'
  | 'gt' | 'gte' | 'lt' | 'lte' | 'between' | 'lastDays' | 'empty' | 'notEmpty' | 'anyOf' | 'noneOf';

export type AggregateFn = (values: any[], rows: any[]) => any;
export interface PivotModel { on: boolean; rows: string[]; columns: string[]; values: { key: string; fn: string }[] }

export interface GridState {
  sort: SortItem[];
  filter: FilterGroup;
  quickFilter: string;
  columnOrder: string[];
  hidden: string[];
  widths: Record<string, number>;
  pinned: { left: string[]; right: string[] };
  groupBy: string[];
  summaries: Record<string, string>;
  pivot: PivotModel;
  expandAll: boolean;
  /** Ids whose expansion differs from `expandAll`. */
  toggled: Record<string, true>;
  details: RowId[];
  pinnedRows: { top: RowId[]; bottom: RowId[] };
  /** `include`: only ids are selected. `exclude`: everything except ids. */
  selection: { mode: 'include' | 'exclude'; ids: RowId[] };
  page: number;
  /** 0 turns paging off. */
  pageSize: number;
  density: Density;
}

export interface Range { r0: number; c0: number; r1: number; c1: number }
export interface EditState { id: RowId; key: string; mode: 'cell' | 'row'; draft: Record<string, any>; errors: Record<string, string>; seeded?: boolean }
export interface UiState {
  active: { row: number; col: number } | null;
  ranges: Range[];
  edit: EditState | null;
  find: { query: string; matches: { row: number; key: string }[]; at: number } | null;
  notice: string | null;
}

export interface CellChange { id: RowId; key: string; value: any }
export interface AppliedChange { id: RowId; key: string; before: any; after: any }

export interface DataQuery { start: number; end: number; sort: SortItem[]; filter: FilterGroup; quickFilter: string; signal: AbortSignal }
export interface DataSource<R = any> {
  getRows(query: DataQuery): Promise<{ rows: R[]; total?: number; hasMore?: boolean }>;
  blockSize?: number;
}
export interface TreeOptions<R = any> {
  /** Full path of a row, root first. Use this or `getParentId`. */
  getPath?(row: R): string[];
  getParentId?(row: R): RowId | null | undefined;
  label?(row: R): string;
  title?: string; width?: number;
  /** Lazy children, used with `getParentId`. */
  hasChildren?(row: R): boolean;
  loadChildren?(row: R): Promise<R[]>;
}

export interface GridOptions<R = any> {
  rows?: R[];
  columns: Column<R>[];
  columnGroups?: ColumnGroup[];
  getRowId?(row: R): RowId;
  initialState?: Partial<GridState>;
  tree?: TreeOptions<R>;
  source?: DataSource<R>;
  aggregates?: Record<string, AggregateFn>;
  rowHeight?: number | 'auto' | ((row: R) => number);
  detailHeight?: number | ((row: R) => number);
  isRowSelectable?(row: R): boolean;
  onStateChange?(state: GridState): void;
  onRowsChange?(rows: R[], changes: AppliedChange[]): void;
  /** Persist edits. Rejecting the promise rolls the edit back. */
  onCommit?(changes: AppliedChange[], rows: R[]): void | Promise<unknown>;
  onSelectionChange?(selection: GridState['selection']): void;
}

/** A node in the group, tree or pivot hierarchy. `row` is -1 for generated parents. */
export interface GroupNode {
  id: string; key: any; label: string; column: string; depth: number; row: number;
  leaves: number[]; children: GroupNode[] | null; agg: Record<string, any>;
}
export type DisplayRow<R = any> =
  | { kind: 'row'; id: RowId; row: R; index: number; depth: number; node?: GroupNode }
  | { kind: 'group'; id: string; node: GroupNode; depth: number }
  | { kind: 'detail'; id: string; rowId: RowId; row: R; depth: number }
  | { kind: 'loading'; id: string; depth: number };
