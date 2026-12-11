import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  TemplateRef,
  viewChild,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  CurrencyPipe,
  DatePipe,
  DecimalPipe,
  NgClass,
  NgTemplateOutlet,
} from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Subject } from "rxjs";
import { debounceTime, distinctUntilChanged } from "rxjs/operators";
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideArrowUpDown,
  LucideCheck,
  LucideEllipsisVertical,
  LucideEye,
  LucideInbox,
  LucidePencil,
  LucideRotateCcw,
  LucideSearch,
  LucideTrash2,
  LucideX,
} from "@lucide/angular";
import { TranslatePipe } from "@ngx-translate/core";
import { Paginator } from "@rose-app/ui";
import { Popover } from "@openng/optimus-ui/popover";
import {
  ColumnAlign,
  SortEvent,
  SortOrder,
  TableAction,
  TableActionEvent,
  TableColumn,
} from "./dynamic-table.types";

@Component({
  selector: "app-dynamic-table",
  standalone: true,
  imports: [
    NgClass,
    NgTemplateOutlet,
    DatePipe,
    DecimalPipe,
    CurrencyPipe,
    FormsModule,
    TranslatePipe,
    Paginator,
    LucideSearch,
    LucideArrowUpDown,
    LucideArrowUp,
    LucideArrowDown,
    LucidePencil,
    LucideTrash2,
    LucideEye,
    LucideRotateCcw,
    LucideCheck,
    LucideInbox,
    LucideX,
    LucideEllipsisVertical,
    Popover,
  ],
  templateUrl: "./dynamic-table.html",
  styleUrl: "./dynamic-table.css",
})
export class DynamicTable<T = Record<string, unknown>> implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchSubject = new Subject<string>();

  // Inputs
  data = input.required<T[]>();
  columns = input.required<TableColumn<T>[]>();
  loading = input<boolean>(false);
  totalRecords = input<number>(0);
  page = input<number>(1);
  pageSize = input<number>(10);
  totalPages = input<number | null>(null);
  serverSide = input<boolean>(false);
  sortable = input<boolean>(true);
  currentSort = input<SortEvent | null>(null);
  searchable = input<boolean>(true);
  searchPlaceholder = input<string>("dashboard.table.search-placeholder");
  searchValue = input<string>("");
  searchDebounceTime = input<number>(300);
  actions = input<TableAction<T>[] | null>(null);
  actionsHeader = input<string>("dashboard.table.actions");
  actionsAlign = input<ColumnAlign>("end");
  emptyMessage = input<string>("dashboard.table.no-data");
  emptyDescription = input<string>("dashboard.table.no-data-desc");
  skeletonRowsCount = input<number>(5);
  customTemplates = input<
    Record<
      string,
      TemplateRef<{
        $implicit: T;
        row: T;
        col: TableColumn<T>;
        value: unknown;
      }>
    >
  >({});

  // Outputs
  sortChange = output<SortEvent>();
  pageChange = output<number>();
  searchChange = output<string>();
  actionClick = output<TableActionEvent<T>>();
  edit = output<T>();
  delete = output<T>();
  view = output<T>();
  rowClick = output<T>();

  // Internal state
  internalSearch = signal<string>("");

  // One actions popover is shared by all rows; activeRow is the row whose menu is open
  private readonly actionsMenu = viewChild<Popover>("actionsMenu");
  activeRow = signal<T | null>(null);
  activeRowActions = computed<TableAction<T>[]>(() => {
    const row = this.activeRow();
    return row ? this.getVisibleActions(row) : [];
  });
  internalSort = signal<SortEvent | null>(null);

  // Effective sort state (currentSort input takes precedence if provided)
  activeSort = computed<SortEvent | null>(() => {
    return this.currentSort() ?? this.internalSort();
  });

  // Effective total pages
  effectiveTotalPages = computed<number>(() => {
    const tp = this.totalPages();
    if (tp != null && tp > 0) {
      return tp;
    }
    const total =
      this.totalRecords() || (this.serverSide() ? 0 : this.data().length);
    const size = this.pageSize() || 10;
    return Math.max(1, Math.ceil(total / size));
  });

  // Total columns count (data columns + actions column if present)
  totalColumnsCount = computed<number>(() => {
    return this.columns().length + (this.actions() ? 1 : 0);
  });

  // Processed data (handles client-side search and sorting when serverSide = false)
  processedData = computed<T[]>(() => {
    const raw = this.data();
    if (this.serverSide()) {
      return raw;
    }

    let result = [...raw];

    // Client-side search filtering
    const query = this.internalSearch().trim().toLowerCase();
    if (query) {
      const cols = this.columns();
      result = result.filter((row) =>
        cols.some((col) => {
          const val = this.getFieldValue(row, col.field);
          if (val == null) return false;
          return String(val).toLowerCase().includes(query);
        }),
      );
    }

    // Client-side sorting
    const sort = this.activeSort();
    if (sort) {
      result.sort((a, b) => {
        const valA = this.getFieldValue(a, sort.field);
        const valB = this.getFieldValue(b, sort.field);

        if (valA == null && valB == null) return 0;
        if (valA == null) return sort.order === "asc" ? 1 : -1;
        if (valB == null) return sort.order === "asc" ? -1 : 1;

        if (typeof valA === "number" && typeof valB === "number") {
          return sort.order === "asc" ? valA - valB : valB - valA;
        }

        const strA = String(valA).toLowerCase();
        const strB = String(valB).toLowerCase();
        const cmp = strA.localeCompare(strB);
        return sort.order === "asc" ? cmp : -cmp;
      });
    }

    return result;
  });

  // Row range for summary display
  displayRange = computed<{ start: number; end: number; total: number }>(() => {
    const total =
      this.totalRecords() || (this.serverSide() ? 0 : this.processedData().length);
    if (total === 0) {
      return { start: 0, end: 0, total: 0 };
    }
    const page = this.page();
    const size = this.pageSize();
    const start = (page - 1) * size + 1;
    const end = Math.min(page * size, total);
    return { start, end, total };
  });

  ngOnInit(): void {
    if (this.searchValue()) {
      this.internalSearch.set(this.searchValue());
    }

    this.searchSubject
      .pipe(
        debounceTime(this.searchDebounceTime()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((query) => {
        this.searchChange.emit(query);
      });
  }

  // Nested property accessor (e.g. 'category.title', '_count.products')
  getFieldValue(row: T, field: keyof T | string): unknown {
    if (!row || !field) return null;
    const path = String(field).split(".");
    let current: unknown = row;
    for (const part of path) {
      if (current == null || typeof current !== "object") {
        return null;
      }
      current = (current as Record<string, unknown>)[part];
    }
    return current;
  }

  // Formatter for cell content
  formatValue(row: T, col: TableColumn<T>): string {
    const raw = this.getFieldValue(row, col.field);
    if (col.formatter) {
      return col.formatter(raw, row);
    }
    if (raw == null) {
      return "-";
    }
    return String(raw);
  }

  // Alignment classes
  getAlignmentClass(align?: ColumnAlign): string {
    switch (align) {
      case "center":
        return "text-center justify-center";
      case "end":
        return "text-end justify-end";
      case "start":
      default:
        return "text-start justify-start";
    }
  }

  // Sorting
  onSort(col: TableColumn<T>): void {
    if (!this.sortable() || col.sortable === false) {
      return;
    }
    const field = String(col.field);
    const current = this.activeSort();

    let newOrder: SortOrder = "asc";
    if (current && current.field === field) {
      newOrder = current.order === "asc" ? "desc" : "asc";
    }

    const sortEvent: SortEvent = { field, order: newOrder };
    this.internalSort.set(sortEvent);
    this.sortChange.emit(sortEvent);
  }

  isColumnSorted(col: TableColumn<T>): boolean {
    const sort = this.activeSort();
    return sort !== null && sort.field === String(col.field);
  }

  getColumnSortOrder(col: TableColumn<T>): SortOrder | null {
    const sort = this.activeSort();
    if (sort && sort.field === String(col.field)) {
      return sort.order;
    }
    return null;
  }

  // Search input handler
  onSearchInput(value: string): void {
    this.internalSearch.set(value);
    this.searchSubject.next(value);
  }

  clearSearch(): void {
    this.internalSearch.set("");
    this.searchSubject.next("");
  }

  // Pagination handler
  onPageChange(newPage: number): void {
    if (newPage !== this.page()) {
      this.pageChange.emit(newPage);
    }
  }

  // Actions
  onActionClick(action: TableAction<T>, row: T, event: MouseEvent): void {
    event.stopPropagation();
    if (this.isActionDisabled(action, row)) {
      return;
    }

    this.actionClick.emit({ action: action.id, row });

    if (action.id === "edit") {
      this.edit.emit(row);
    } else if (action.id === "delete") {
      this.delete.emit(row);
    } else if (action.id === "view") {
      this.view.emit(row);
    }
  }

  // Opens the actions menu under the clicked row's trigger, or closes it if already open
  openActionsMenu(row: T, event: MouseEvent): void {
    event.stopPropagation();
    this.activeRow.set(row);
    this.actionsMenu()?.toggle(event);
  }

  // Runs an action picked from the menu, then closes the menu
  onMenuActionClick(action: TableAction<T>, event: MouseEvent): void {
    const row = this.activeRow();
    if (!row || this.isActionDisabled(action, row)) return;
    this.onActionClick(action, row, event);
    this.actionsMenu()?.hide();
  }

  getVisibleActions(row: T): TableAction<T>[] {
    return (this.actions() ?? []).filter((action) =>
      this.isActionVisible(action, row),
    );
  }

  isActionVisible(action: TableAction<T>, row: T): boolean {
    return action.visible ? action.visible(row) : true;
  }

  isActionDisabled(action: TableAction<T>, row: T): boolean {
    return action.disabled ? action.disabled(row) : false;
  }

  onRowClick(row: T): void {
    this.rowClick.emit(row);
  }

  // Badge class helper
  getBadgeClass(row: T, col: TableColumn<T>): string {
    const val = this.getFieldValue(row, col.field);
    if (col.badgeClass) {
      return col.badgeClass(val, row);
    }
    return "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
  }

  // Image error fallback
  onImageError(event: Event, fallback?: string): void {
    const img = event.target as HTMLImageElement;
    if (img && fallback) {
      img.src = fallback;
    } else if (img) {
      img.style.display = "none";
    }
  }

  // Template type helper
  getCustomTemplate(
    field: keyof T | string,
  ):
    | TemplateRef<{
        $implicit: T;
        row: T;
        col: TableColumn<T>;
        value: unknown;
      }>
    | undefined {
    return this.customTemplates()[String(field)];
  }

  asNumeric(value: unknown): number | null {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const parsed = Number(value);
      return isNaN(parsed) ? null : parsed;
    }
    return null;
  }

  asDate(value: unknown): string | number | Date | null {
    if (
      value instanceof Date ||
      typeof value === "string" ||
      typeof value === "number"
    ) {
      return value;
    }
    return null;
  }

  asCurrency(value: unknown): number | string | null {
    if (typeof value === "number" || typeof value === "string") {
      return value;
    }
    return null;
  }

  asString(value: unknown): string | null {
    if (value == null) return null;
    return String(value);
  }
}
