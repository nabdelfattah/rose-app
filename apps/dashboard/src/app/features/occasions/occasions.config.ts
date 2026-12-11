import {
  TableAction,
  TableColumn,
} from "../../shared/components/dynamic-table/dynamic-table.types";
import { Occasion } from "./model/occasion";

export const PAGE_SIZE = 10;
export const SEARCH_DEBOUNCE_MS = 400;

export const OCCASION_COLUMNS: TableColumn<Occasion>[] = [
  {
    field: "image",
    header: "dashboard.occasions.columns.image",
    type: "image",
    sortable: false,
    width: "5rem",
  },
  { field: "title", header: "dashboard.occasions.columns.title" },
  {
    field: "description",
    header: "dashboard.occasions.columns.description",
    formatter: (value) => (value as string) || "-",
  },
  {
    field: "createdAt",
    header: "dashboard.occasions.columns.created-at",
    type: "date",
    dateFormat: "mediumDate",
  },
];

// Immutable occasions can't be changed by the API
export const OCCASION_ACTIONS: TableAction<Occasion>[] = [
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
