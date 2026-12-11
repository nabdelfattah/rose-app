import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTranslateService } from "@ngx-translate/core";
import { MessageService } from "@openng/optimus-ui/api";
import { of } from "rxjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Products } from "./products";
import { Product, ProductsResponse } from "./model/product";
import { ProductService } from "./services/product.service";

const product = (id: string): Product => ({
  id,
  title: `Product ${id}`,
  description: "",
  rating: 0,
  ratings: 0,
  stock: 10,
  price: "100",
  discountType: null,
  discountValue: null,
  cover: "",
  gallery: "[]",
  categoryId: "c1",
  subCategoryId: null,
  immutable: false,
  deletedAt: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
});

const response = (data: Product[], page = 1): ProductsResponse => ({
  status: true,
  code: 200,
  payload: {
    data,
    metadata: { page, limit: 10, total: data.length, totalPages: 2 },
  },
});

describe("Products", () => {
  let component: Products;
  let fixture: ComponentFixture<Products>;
  let service: {
    getProducts: ReturnType<typeof vi.fn>;
    deleteProduct: ReturnType<typeof vi.fn>;
    // the add and update in another component
  };

  beforeEach(async () => {
    service = {
      getProducts: vi.fn(() => of(response([product("1")]))),
      deleteProduct: vi.fn(() => of({})),
    };

    await TestBed.configureTestingModule({
      imports: [Products],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        MessageService,
        { provide: ProductService, useValue: service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Products);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => vi.useRealTimers());

  it("should create and load the first page", () => {
    expect(component).toBeTruthy();
    expect(service.getProducts).toHaveBeenCalledWith("", 1);
    expect(component.rows().length).toBe(1);
  });

  describe("search", () => {
    beforeEach(() => vi.useFakeTimers());

    it("calls the API once, with the last term, after the user stops typing", () => {
      component.onSearch("r");
      component.onSearch("ro");
      component.onSearch("rose ");
      vi.advanceTimersByTime(399); // لسه ماكملتش 400 ملي ت
      expect(component.searchTerm()).toBe(""); // no search term yet (debounce)

      vi.advanceTimersByTime(1);
      fixture.detectChanges();
      expect(component.searchTerm()).toBe("rose");
      expect(service.getProducts).toHaveBeenLastCalledWith("rose", 1);
      expect(service.getProducts).toHaveBeenCalledTimes(2); // when page load and after type "rose"
    });

    it("starts a new search from the first page", () => {
      component.onPageChange(2);
      component.onSearch("rose");
      vi.advanceTimersByTime(400);

      expect(component.page()).toBe(1);
    });
  });

  describe("delete", () => {
    it("deletes the selected product, closes the dialog and reloads", () => {
      component.productToDelete.set(product("1"));

      component.confirmDelete();
      fixture.detectChanges();

      expect(service.deleteProduct).toHaveBeenCalledWith("1");
      expect(component.productToDelete()).toBeNull();
      expect(component.isDeleting()).toBe(false);
      expect(service.getProducts).toHaveBeenCalledTimes(2); // page load + reload after delete
    });
  });
});
