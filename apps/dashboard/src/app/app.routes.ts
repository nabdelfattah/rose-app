import { Route } from "@angular/router";
import { adminGuard } from "./core/guards/admin-gaurd/admin-guard";

// HttpClient + interceptors are NOT provided here: they come from the shell's app.config
// (or the dashboard's app.config when it runs standalone). A route-level provideHttpClient
// would create a separate HttpClient that skips the shared interceptors.
export const appRoutes: Route[] = [
  {
    path: "",
    canActivate: [adminGuard],
    loadComponent: () =>
      import("./layout/main-layout/main-layout").then((c) => c.MainLayout),
    data: { breadcrumb: "dashboard.sidebar.dashboard" },
    children: [
      {
        path: "",
        redirectTo: "overview",
        pathMatch: "full",
      },
      {
        path: "overview",
        loadComponent: () =>
          import("./features/overview/overview").then((c) => c.Overview),
        title: "Overview",
      },
      {
        path: "categories",
        data: { breadcrumb: "dashboard.sidebar.categories" },
        children: [
          {
            path: "",
            loadComponent: () =>
              import("./features/categories/categories").then(
                (c) => c.Categories,
              ),
            title: "Categories",
          },
          {
            path: "add",
            loadComponent: () =>
              import(
                "./features/categories/components/category-form/category-form"
              ).then((c) => c.CategoryForm),
            title: "Add Category",
            data: { breadcrumb: "dashboard.categories.submit" },
          },
          {
            path: ":id/edit",
            loadComponent: () =>
              import(
                "./features/categories/components/category-form/category-form"
              ).then((c) => c.CategoryForm),
            title: "Edit Category",
            data: { breadcrumb: "dashboard.categories.edit" },
          },
        ],
      },
      {
        path: "occasions",
        data: { breadcrumb: "dashboard.sidebar.occasions" },
        children: [
          {
            path: "",
            loadComponent: () =>
              import("./features/occasions/occasions").then(
                (c) => c.Occasions,
              ),
            title: "Occasions",
          },
          {
            path: "add",
            loadComponent: () =>
              import(
                "./features/occasions/components/occasion-form/occasion-form"
              ).then((c) => c.OccasionForm),
            title: "Add Occasion",
            data: { breadcrumb: "dashboard.occasions.submit" },
          },
          {
            path: ":id/edit",
            loadComponent: () =>
              import(
                "./features/occasions/components/occasion-form/occasion-form"
              ).then((c) => c.OccasionForm),
            title: "Update Occasion",
            data: { breadcrumb: "dashboard.occasions.edit" },
          },
        ],
      },
      {
        path: "products",
        data: { breadcrumb: "dashboard.sidebar.products" },
        children: [
          {
            path: "",
            loadComponent: () =>
              import("./features/products/products").then((c) => c.Products),
            title: "Products",
          },
          {
            path: "add",
            loadComponent: () =>
              import(
                "./features/products/components/product-form/product-form"
              ).then((c) => c.ProductForm),
            title: "Add Product",
            data: { breadcrumb: "dashboard.products.submit" },
          },
          {
            path: ":id/edit",
            loadComponent: () =>
              import(
                "./features/products/components/product-form/product-form"
              ).then((c) => c.ProductForm),
            title: "Update Product",
            data: { breadcrumb: "dashboard.products.edit" },
          },
        ],
      },
      {
        path: "account",
        loadComponent: () =>
          import("./features/account/account").then((c) => c.Account),
        title: "Account",
        data: { breadcrumb: "dashboard.sidebar.account" },
      },
    ],
  },

  // Error Pages
  {
    path: "unauthorized",
    loadComponent: () =>
      import("./pages/errors/unauthorized/unauthorized").then(
        (c) => c.Unauthorized,
      ),
    title: "Unauthorized",
  },
  {
    path: "server-error",
    loadComponent: () =>
      import("./layout/main-layout/main-layout").then((c) => c.MainLayout),
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./pages/errors/server-error/server-error").then(
            (c) => c.ServerError,
          ),
        title: "Server Error",
      },
    ],
  },
  {
    path: "**",
    loadComponent: () =>
      import("./layout/main-layout/main-layout").then((c) => c.MainLayout),
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./pages/errors/not-found/not-found").then((c) => c.NotFound),
        title: "Not Found",
      },
    ],
  },
];
