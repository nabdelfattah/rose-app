import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { environment } from "../../../../environments/environment";
import {
  ProductPayload,
  ProductResponse,
  ProductsResponse,
} from "../model/product";
import { PAGE_SIZE } from "../products.config";
import { ProductService } from "./product.service";

const PRODUCTS_URL = `${environment.baseUrl}products`;

const productsResponse: ProductsResponse = {
  status: true,
  code: 200,
  payload: {
    data: [
      {
        id: "1",
        title: "Wedding Flowers",
        description: "White wedding flowers",
        rating: 0,
        ratings: 0,
        stock: 176,
        price: "440",
        discountType: "FIXED",
        discountValue: "50",
        cover: "https://example.com/cover.png",
        gallery: '["https://example.com/1.png"]',
        categoryId: "c1",
        subCategoryId: null,
        immutable: false,
        deletedAt: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    ],
    metadata: { page: 1, limit: 20, total: 1, totalPages: 1 },
  },
};

const payload: ProductPayload = {
  title: "Wedding Flowers",
  description: "White wedding flowers",
  price: 440,
  stock: 176,
  discountType: "FIXED",
  discountValue: 50,
  cover: "/api/upload/temp/abc",
  gallery: ["/api/upload/temp/def"],
  categoryId: "c1",
  occasionIds: ["o1"],
};

describe("ProductService", () => {
  let service: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  // GET
  it("requests the first page with default params", () => {
    let result: ProductsResponse | undefined;
    service.getProducts().subscribe((res) => (result = res));

    const req = http.expectOne((r) => r.url === PRODUCTS_URL);
    expect(req.request.method).toBe("GET");
    expect(req.request.params.get("search")).toBe("");
    expect(req.request.params.get("page")).toBe("1");
    expect(req.request.params.get("limit")).toBe(String(PAGE_SIZE));

    req.flush(productsResponse);
    expect(result).toEqual(productsResponse);
  });

  // GET by ID
  it("requests a single product by id", () => {
    const res: ProductResponse = {
      status: true,
      code: 200,
      payload: { product: productsResponse.payload.data[0] },
    };
    let result: ProductResponse | undefined;

    service.getProductById("1").subscribe((r) => (result = r));

    const req = http.expectOne(`${PRODUCTS_URL}/1`);
    expect(req.request.method).toBe("GET");
    req.flush(res);
    expect(result).toEqual(res);
  });

  // POST
  it("posts the payload to the products endpoint", () => {
    service.addProduct(payload).subscribe();

    const req = http.expectOne(PRODUCTS_URL);
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual(payload);
    req.flush({ status: true, code: 201, message: "created" });
  });

  // PATCH
  it("patches the product by id", () => {
    service.updateProduct(payload, "1").subscribe();

    const req = http.expectOne(`${PRODUCTS_URL}/1`);
    expect(req.request.method).toBe("PATCH");
    expect(req.request.body).toEqual(payload);
    req.flush({ status: true, code: 200, message: "updated" });
  });

  // DELETE
  it("deletes the product by id", () => {
    service.deleteProduct("1").subscribe();

    const req = http.expectOne(`${PRODUCTS_URL}/1`);
    expect(req.request.method).toBe("DELETE");
    req.flush({ status: true, code: 200, message: "deleted" });
  });
});
