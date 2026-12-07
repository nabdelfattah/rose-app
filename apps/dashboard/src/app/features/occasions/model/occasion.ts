export interface OccasionsResponse {
  status: boolean;
  code: number;
  payload: Payload;
}

export interface Payload {
  data: Occasion[];
  metadata: Metadata;
}

export interface Occasion {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
  immutable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Metadata {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface OccasionPayload {
  title: string;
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

export interface OccasionResponse {
  status: boolean;
  code: number;
  payload: { occasion: Occasion };
}
