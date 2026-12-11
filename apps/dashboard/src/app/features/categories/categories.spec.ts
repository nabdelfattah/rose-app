import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, provideRouter, Router } from "@angular/router";
import { provideTranslateService } from "@ngx-translate/core";
import { MessageService } from "@openng/optimus-ui/api";
import { of } from "rxjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Categories } from "./categories";
import { Category, CategoriesResponse } from "./model/category";
import { CategoryService } from "./services/category.service";

const category = (id: string): Category => ({
  id,
  title: `Category ${id}`,
  description: "",
  image: "",
  immutable: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  subCategories: [],
  _count: { products: 0 },
});

const response = (data: Category[], page = 1): CategoriesResponse => ({
  status: true,
  code: 200,
  payload: {
    data,
    metadata: { page, limit: 10, total: data.length, totalPages: 2 },
  },
});

describe("Categories", () => {
  let component: Categories;
  let fixture: ComponentFixture<Categories>;
  let service: {
    getCategories: ReturnType<typeof vi.fn>;
    deleteCategory: ReturnType<typeof vi.fn>;
    // the add and update in another component
  };

  beforeEach(async () => {
    service = {
      getCategories: vi.fn(() => of(response([category("1")]))),
      deleteCategory: vi.fn(() => of({})),
    };

    await TestBed.configureTestingModule({
      imports: [Categories],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        MessageService,
        { provide: CategoryService, useValue: service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Categories);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => vi.useRealTimers());

  it("should create and load the first page", () => {
    expect(component).toBeTruthy();
    expect(service.getCategories).toHaveBeenCalledWith("", 1);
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
      expect(service.getCategories).toHaveBeenLastCalledWith("rose", 1);
      expect(service.getCategories).toHaveBeenCalledTimes(2); // when page load and after type "rose"
    });

    it("starts a new search from the first page", () => {
      component.onPageChange(2);
      component.onSearch("rose");
      vi.advanceTimersByTime(400);

      expect(component.page()).toBe(1);
    });

    it("ignores a term that only differs by whitespace", () => {
      component.onSearch("rose");
      vi.advanceTimersByTime(400);
      component.page.set(2);
      component.onSearch(" rose ");
      vi.advanceTimersByTime(400);

      expect(component.page()).toBe(2);
    });
  });
});
