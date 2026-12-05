import { HttpClient } from "@angular/common/http";
import { inject, Service } from "@angular/core";
import { environment } from "../../../../environments/environment";
import { Observable } from "rxjs";
import { CategoriesResponse, CategoryPayload } from "../model/category";

@Service()
export class CategoryService {
  private readonly httpClient = inject(HttpClient);

  getCategories(
    search = "",
    page = 1,
    limit = 20,
  ): Observable<CategoriesResponse> {
    return this.httpClient.get<CategoriesResponse>(
      `${environment.baseUrl}categories`,
      {
        params: { search, page, limit },
      },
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
