import {
  TableAction,
  TableColumn,
} from "../../shared/components/dynamic-table/dynamic-table.types";
import { Product } from "./model/product";

export const PAGE_SIZE = 10;
export const SEARCH_DEBOUNCE_MS = 400;
// The API's max page size: used to load all categories / occasions for the form's selects
export const OPTIONS_LIMIT = 100;

export const PRODUCT_COLUMNS: TableColumn<Product>[] = [
  {
    field: "cover",
    header: "dashboard.products.columns.cover",
    type: "image",
    sortable: false,
    width: "5rem",
  },
  { field: "title", header: "dashboard.products.columns.title" },
  {
    field: "price",
    header: "dashboard.products.columns.price",
    type: "currency",
    currencyCode: "EGP",
  },
  {
    field: "stock",
    header: "dashboard.products.columns.stock",
    type: "number",
    align: "center",
  },
  {
    field: "category.title",
    header: "dashboard.products.columns.category",
    formatter: (value) => (value as string) || "-",
  },
  {
    field: "createdAt",
    header: "dashboard.products.columns.created-at",
    type: "date",
    dateFormat: "mediumDate",
  },
];

// Immutable products can't be changed by the API
export const PRODUCT_ACTIONS: TableAction<Product>[] = [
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

// The gallery comes as a JSON string of URLs, e.g. '["https://..."]'
export function parseGallery(gallery: string | null | undefined): string[] {
  if (!gallery) return [];
  try {
    const urls: unknown = JSON.parse(gallery);
    return Array.isArray(urls) ? urls.filter((url) => typeof url === "string") : [];
  } catch {
    return [];
  }
}

// The form works with a fixed discount amount (as in the design),
// so a percent discount is converted to the amount it takes off the price
export function discountAmount(product?: Product): number | null {
  if (!product?.discountType || product.discountValue == null) return null;

  const value = Number(product.discountValue);
  if (product.discountType === "FIXED") return value;
  return Math.round(Number(product.price) * value) / 100;
}

// Price after discount, never below 0
export function priceAfterDiscount(price: unknown, discount: unknown): number | null {
  if (price === null || price === "" || price === undefined) return null;
  return Math.max(Number(price) - Number(discount || 0), 0);
}
