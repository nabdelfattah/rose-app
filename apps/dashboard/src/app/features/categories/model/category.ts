export interface CategoriesResponse {
  status: boolean;
  code: number;
  payload: Payload;
}

export interface Payload {
  data: Category[];
  metadata: Metadata;
}

export interface Category {
  id: string;
  title: string;
  description: string;
  image: string;
  immutable: boolean;
  createdAt: string;
  updatedAt: string;
  subCategories: any[];
  _count: Count;
}

export interface Count {
  products: number;
}

export interface Metadata {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CategoryPayload {
  title: string;
  description: string;
  image?: string;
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

export interface CategoryResponse {
  status: boolean;
  code: number;
  payload: { category: Category };
}
