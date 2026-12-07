import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTranslateService } from "@ngx-translate/core";
import { MessageService } from "@openng/optimus-ui/api";
import { of } from "rxjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Occasions } from "./occasions";
import { Occasion, OccasionsResponse } from "./model/occasion";
import { OccasionService } from "./services/occasion.service";

const occasion = (id: string): Occasion => ({
  id,
  title: `Occasion ${id}`,
  description: "",
  image: "",
  immutable: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
});

const response = (data: Occasion[], page = 1): OccasionsResponse => ({
  status: true,
  code: 200,
  payload: {
    data,
    metadata: { page, limit: 10, total: data.length, totalPages: 2 },
  },
});

describe("Occasions", () => {
  let component: Occasions;
  let fixture: ComponentFixture<Occasions>;
  let service: {
    getOccasions: ReturnType<typeof vi.fn>;
    deleteOccasion: ReturnType<typeof vi.fn>;
    // the add and update in another component
  };

  beforeEach(async () => {
    service = {
      getOccasions: vi.fn(() => of(response([occasion("1")]))),
      deleteOccasion: vi.fn(() => of({})),
    };

    await TestBed.configureTestingModule({
      imports: [Occasions],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        MessageService,
        { provide: OccasionService, useValue: service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Occasions);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => vi.useRealTimers());

  it("should create and load the first page", () => {
    expect(component).toBeTruthy();
    expect(service.getOccasions).toHaveBeenCalledWith("", 1);
    expect(component.rows().length).toBe(1);
  });

  describe("search", () => {
    beforeEach(() => vi.useFakeTimers());

    it("calls the API once, with the last term, after the user stops typing", () => {
      component.onSearch("w");
      component.onSearch("we");
      component.onSearch("wedding ");
      vi.advanceTimersByTime(399); // لسه ماكملتش 400 ملي ت
      expect(component.searchTerm()).toBe(""); // no search term yet (debounce)

      vi.advanceTimersByTime(1);
      fixture.detectChanges();
      expect(component.searchTerm()).toBe("wedding");
      expect(service.getOccasions).toHaveBeenLastCalledWith("wedding", 1);
      expect(service.getOccasions).toHaveBeenCalledTimes(2); // when page load and after type "wedding"
    });

    it("starts a new search from the first page", () => {
      component.onPageChange(2);
      component.onSearch("wedding");
      vi.advanceTimersByTime(400);

      expect(component.page()).toBe(1);
    });

    it("ignores a term that only differs by whitespace", () => {
      component.onSearch("wedding");
      vi.advanceTimersByTime(400);
      component.page.set(2);
      component.onSearch(" wedding ");
      vi.advanceTimersByTime(400);

      expect(component.page()).toBe(2);
    });
  });

  describe("delete", () => {
    it("deletes the selected occasion, closes the dialog and reloads", () => {
      component.occasionToDelete.set(occasion("1"));

      component.confirmDelete();
      fixture.detectChanges();

      expect(service.deleteOccasion).toHaveBeenCalledWith("1");
      expect(component.occasionToDelete()).toBeNull();
      expect(component.isDeleting()).toBe(false);
      expect(service.getOccasions).toHaveBeenCalledTimes(2); // page load + reload after delete
    });
  });
});
