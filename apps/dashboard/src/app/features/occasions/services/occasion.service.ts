import { HttpClient } from "@angular/common/http";
import { inject, Service } from "@angular/core";
import { environment } from "../../../../environments/environment";
import { Observable } from "rxjs";
import {
  OccasionPayload,
  OccasionResponse,
  OccasionsResponse,
  UploadResponse,
} from "../model/occasion";
import { PAGE_SIZE } from "../occasions.config";

@Service()
export class OccasionService {
  private readonly httpClient = inject(HttpClient);

  getOccasions(
    search = "",
    page = 1,
    limit = PAGE_SIZE,
  ): Observable<OccasionsResponse> {
    return this.httpClient.get<OccasionsResponse>(
      `${environment.baseUrl}occasions`,
      {
        params: { search, page, limit },
      },
    );
  }

  getOccasionById(id: string): Observable<OccasionResponse> {
    return this.httpClient.get<OccasionResponse>(
      `${environment.baseUrl}occasions/${id}`,
    );
  }

  // The occasions API takes an image URL, so files are uploaded here first
  uploadImage(file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append("image", file);
    return this.httpClient.post<UploadResponse>(
      `${environment.baseUrl}upload`,
      formData,
    );
  }

  addOccasion(payload: OccasionPayload) {
    return this.httpClient.post(`${environment.baseUrl}occasions`, payload);
  }

  updateOccasion(payload: OccasionPayload, id: string) {
    return this.httpClient.patch(
      `${environment.baseUrl}occasions/${id}`,
      payload,
    );
  }

  deleteOccasion(id: string) {
    return this.httpClient.delete(`${environment.baseUrl}occasions/${id}`);
  }
}
