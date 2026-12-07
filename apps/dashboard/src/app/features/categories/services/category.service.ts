import { HttpClient } from "@angular/common/http";
import { inject, Service } from "@angular/core";
import { environment } from "../../../../environments/environment";
import { Observable } from "rxjs";
import {
  CategoriesResponse,
  CategoryPayload,
  CategoryResponse,
  UploadResponse,
} from "../model/category";
import { PAGE_SIZE } from "../categories.config";

@Service()
export class CategoryService {
  private readonly httpClient = inject(HttpClient);

  getCategories(
    search = "",
    page = 1,
    limit = PAGE_SIZE,
  ): Observable<CategoriesResponse> {
    return this.httpClient.get<CategoriesResponse>(
      `${environment.baseUrl}categories`,
      {
        params: { search, page, limit },
      },
    );
  }

  getCategoryById(id: string): Observable<CategoryResponse> {
    return this.httpClient.get<CategoryResponse>(
      `${environment.baseUrl}categories/${id}`,
    );
  }

  // The categories API takes an image URL, so files are uploaded here first
  uploadImage(file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append("image", file);
    return this.httpClient.post<UploadResponse>(
      `${environment.baseUrl}upload`,
      formData,
    );
  }

  addCategory(payload: CategoryPayload) {
    return this.httpClient.post(`${environment.baseUrl}categories`, payload);
  }

  updateCategory(payload: CategoryPayload, id: string) {
    return this.httpClient.patch(
      `${environment.baseUrl}categories/${id}`,
      payload,
    );
  }

  deleteCategory(id: string) {
    return this.httpClient.delete(`${environment.baseUrl}categories/${id}`);
  }
}
