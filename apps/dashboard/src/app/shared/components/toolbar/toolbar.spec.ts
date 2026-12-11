import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTranslateService } from "@ngx-translate/core";
import { beforeEach, describe, expect, it } from "vitest";
import { Toolbar } from "./toolbar";

describe("Toolbar", () => {
  let component: Toolbar;
  let fixture: ComponentFixture<Toolbar>;
  let el: HTMLElement;

  // No translations are loaded, so the translate pipe renders keys/plain text as-is
  const addButton = () => el.querySelector("a") as HTMLAnchorElement;
  const searchInput = () => el.querySelector("input") as HTMLInputElement;

  const type = (value: string) => {
    searchInput().value = value;
    searchInput().dispatchEvent(new Event("input"));
  };

  const setInput = (name: string, value: unknown) => {
    fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Toolbar],
      providers: [provideRouter([]), provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(Toolbar);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("title", "All Categories");
    fixture.componentRef.setInput("addLabel", "Add a new category");
    fixture.componentRef.setInput("addLink", "/categories/add");
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  describe("title", () => {
    it("renders the title in the heading", () => {
      expect(el.querySelector("h1")?.textContent?.trim()).toBe(
        "All Categories",
      );
    });

    it("updates when the title input changes", () => {
      setInput("title", "All Occasions");

      expect(el.querySelector("h1")?.textContent?.trim()).toBe("All Occasions");
    });
  });

  describe("add button", () => {
    it("renders the label and an accessible name", () => {
      expect(addButton().textContent).toContain("Add a new category");
      expect(addButton().getAttribute("aria-label")).toBe("Add a new category");
    });

    it("links to addLink given as a string", () => {
      expect(addButton().getAttribute("href")).toBe("/categories/add");
    });
  });

  describe("search", () => {
    it("uses the default placeholder key for the placeholder and accessible name", () => {
      expect(searchInput().placeholder).toBe(
        "dashboard.table.search-placeholder",
      );
      expect(searchInput().getAttribute("aria-label")).toBe(
        "dashboard.table.search-placeholder",
      );
    });

    it("emits every keystroke immediately, without debouncing", () => {
      const emitted: string[] = [];
      component.searchTerms.subscribe((term) => emitted.push(term));

      type("r");
      type("ro");
      type("rose");

      expect(emitted).toEqual(["r", "ro", "rose"]);
    });

    it("emits an empty string when the box is cleared", () => {
      const emitted: string[] = [];
      component.searchTerms.subscribe((term) => emitted.push(term));

      type("rose");
      type("");

      expect(emitted).toEqual(["rose", ""]);
    });
  });
});
