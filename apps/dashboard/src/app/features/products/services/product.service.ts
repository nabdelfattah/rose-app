import { HttpClient } from "@angular/common/http";
import { inject, Service } from "@angular/core";
import { environment } from "../../../../environments/environment";
import { Observable } from "rxjs";
import {
  ProductPayload,
  ProductResponse,
  ProductsResponse,
  UploadResponse,
} from "../model/product";
import { PAGE_SIZE } from "../products.config";

@Service()
export class ProductService {
  private readonly httpClient = inject(HttpClient);

  getProducts(
    search = "",
    page = 1,
    limit = PAGE_SIZE,
  ): Observable<ProductsResponse> {
    return this.httpClient.get<ProductsResponse>(
      `${environment.baseUrl}products`,
      {
        params: { search, page, limit },
      },
    );
  }

  getProductById(id: string): Observable<ProductResponse> {
    return this.httpClient.get<ProductResponse>(
      `${environment.baseUrl}products/${id}`,
    );
  }

  // The products API takes image URLs, so files are uploaded here first
  uploadImage(file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append("image", file);
    return this.httpClient.post<UploadResponse>(
      `${environment.baseUrl}upload`,
      formData,
    );
  }

  addProduct(payload: ProductPayload) {
    return this.httpClient.post(`${environment.baseUrl}products`, payload);
  }

  updateProduct(payload: ProductPayload, id: string) {
    return this.httpClient.patch(
      `${environment.baseUrl}products/${id}`,
      payload,
    );
  }

  deleteProduct(id: string) {
    return this.httpClient.delete(`${environment.baseUrl}products/${id}`);
  }
}
