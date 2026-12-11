export interface ProductsResponse {
  status: boolean;
  code: number;
  payload: Payload;
}

export interface Payload {
  data: Product[];
  metadata: Metadata;
}

export type DiscountType = "PERCENT" | "FIXED";

export interface Product {
  id: string;
  title: string;
  description: string | null;
  rating: number;
  ratings: number;
  stock: number;
  price: string | number;
  discountType: DiscountType | null;
  discountValue: string | number | null;
  cover: string | null;
  gallery: string | null;
  categoryId: string;
  subCategoryId: string | null;
  immutable: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category?: { id: string; title: string } | null;
  occasions?: ProductOccasion[];
}

export interface ProductOccasion {
  id: string;
  productId: string;
  occasionId: string;
  occasion?: { id: string; title: string };
}

export interface Metadata {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductPayload {
  title: string;
  description: string;
  price: number;
  stock: number;
  discountType?: DiscountType | null;
  discountValue?: number | null;
  cover?: string;
  gallery?: string[];
  categoryId: string;
  occasionIds: string[];
}

export interface ApiResponse {
  status: boolean;
  code: number;
  message: string;
}

export interface UploadResponse {
  status: boolean;
  code: number;
  payload: { url: string };
}

export interface ProductResponse {
  status: boolean;
  code: number;
  payload: { product: Product };
}
