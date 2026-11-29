import { environment } from "../../../../environments/environment";
import { HttpClient } from "@angular/common/http";
import { inject, Service } from "@angular/core";
import { Observable } from "rxjs";
import { RevenuePeriodParam, StatisticsResponse } from "../models/statistics";

@Service()
export class StatisticeService {
  private readonly httpClient = inject(HttpClient);

  getStat(
    revenuePeriod: RevenuePeriodParam = "monthly",
  ): Observable<StatisticsResponse> {
    return this.httpClient.get<StatisticsResponse>(
      `${environment.baseUrl}admin/statistics`,
      { params: { revenuePeriod } },
    );
  }
}
