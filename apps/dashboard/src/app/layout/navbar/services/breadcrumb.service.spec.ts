import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTranslateService } from "@ngx-translate/core";
import { BreadcrumbService } from "./breadcrumb.service";

@Component({ template: "" })
class DummyComponent {}

describe("BreadcrumbService", () => {
  let service: BreadcrumbService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: "",
            data: { breadcrumb: "dashboard.sidebar.dashboard" },
            children: [
              {
                path: "categories",
                component: DummyComponent,
                data: { breadcrumb: "dashboard.sidebar.categories" },
              },
              // no breadcrumb data => no crumb
              { path: "overview", component: DummyComponent },
            ],
          },
        ]),
        // no loader => translate.instant returns the key itself
        provideTranslateService(),
      ],
    });

    service = TestBed.inject(BreadcrumbService);
    router = TestBed.inject(Router);
  });

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  it("should start with no items before any navigation", () => {
    expect(service.items()).toEqual([]);
  });

  it("should build one crumb per route that has breadcrumb data", async () => {
    await router.navigateByUrl("/categories");

    expect(service.items().map((i) => i.label)).toEqual([
      "dashboard.sidebar.dashboard",
      "dashboard.sidebar.categories",
    ]);
  });

  it("should link every crumb except the last one", async () => {
    await router.navigateByUrl("/categories");
    const [parent, current] = service.items();

    expect(parent.routerLink).toBe("/");
    expect(current.routerLink).toBeUndefined();
    expect(current.labelClass).toBe("text-maroon-600");
  });

  it("should skip routes without breadcrumb data", async () => {
    await router.navigateByUrl("/overview");

    expect(service.items().map((i) => i.label)).toEqual([
      "dashboard.sidebar.dashboard",
    ]);
  });
});
