import {
  TableAction,
  TableColumn,
} from "../../shared/components/dynamic-table/dynamic-table.types";
import { Category } from "./model/category";

export const PAGE_SIZE = 10;
export const SEARCH_DEBOUNCE_MS = 400;

export const CATEGORY_COLUMNS: TableColumn<Category>[] = [
  {
    field: "image",
    header: "dashboard.categories.columns.image",
    type: "image",
    sortable: false,
    width: "5rem",
  },
  { field: "title", header: "dashboard.categories.columns.title" },
  {
    field: "description",
    header: "dashboard.categories.columns.description",
    formatter: (value) => (value as string) || "-",
  },
  {
    field: "_count.products",
    header: "dashboard.categories.columns.products",
    type: "number",
    align: "center",
  },
  {
    field: "createdAt",
    header: "dashboard.categories.columns.created-at",
    type: "date",
    dateFormat: "mediumDate",
  },
];

// Immutable categories can't be changed by the API
export const CATEGORY_ACTIONS: TableAction<Category>[] = [
  {
    id: "edit",
    label: "dashboard.table.edit",
    icon: "pencil",
    visible: (row) => !row.immutable,
  },
  {
    id: "delete",
    label: "dashboard.table.delete",
    icon: "trash-2",
    visible: (row) => !row.immutable,
  },
];
