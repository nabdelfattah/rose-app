import { TemplateRef } from "@angular/core";

export type ColumnType =
  | "text"
  | "number"
  | "date"
  | "badge"
  | "image"
  | "currency"
  | "custom";

export type ColumnAlign = "start" | "center" | "end";

export type SortOrder = "asc" | "desc";

export interface SortEvent {
  field: string;
  order: SortOrder;
}

export interface PaginationEvent {
  page: number;
  pageSize: number;
}

export type TableActionType = "edit" | "delete" | "view" | string;

export interface TableAction<T = unknown> {
  id: TableActionType;
  label?: string;
  icon?: "pencil" | "trash-2" | "eye" | "rotate-ccw" | "restore" | "check" | string;
  colorClass?: string;
  visible?: (row: T) => boolean;
  disabled?: (row: T) => boolean;
  customTemplate?: TemplateRef<{
    $implicit: T;
    row: T;
    action: TableAction<T>;
  }>;
}

export interface TableActionEvent<T = unknown> {
  action: TableActionType;
  row: T;
}

export interface TableColumn<T = unknown> {
  field: keyof T | string;
  header: string;
  sortable?: boolean;
  type?: ColumnType;
  align?: ColumnAlign;
  width?: string;
  headerClass?: string;
  cellClass?: string | ((row: T) => string);
  formatter?: (value: unknown, row: T) => string;
  badgeClass?: (value: unknown, row: T) => string;
  imageAlt?: (row: T) => string;
  imageFallback?: string;
  currencyCode?: string;
  dateFormat?: string;
  customTemplate?: TemplateRef<{
    $implicit: T;
    row: T;
    col: TableColumn<T>;
    value: unknown;
  }>;
}
