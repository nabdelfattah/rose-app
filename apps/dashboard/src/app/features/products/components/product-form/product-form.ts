import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { LucideArrowLeft, LucideLoaderCircle } from "@lucide/angular";
import { MessageService } from "@openng/optimus-ui/api";
import { finalize, forkJoin, map, Observable, of, switchMap } from "rxjs";
import { DynamicForm } from "../../../../shared/components/dynamic-form/dynamic-form";
import {
  DynamicField,
  DynamicFieldOption,
} from "../../../../shared/components/dynamic-form/model/dynamic-field.interface";
import { CategoryService } from "../../../categories/services/category.service";
import { OccasionService } from "../../../occasions/services/occasion.service";
import { Product, ProductPayload } from "../../model/product";
import {
  discountAmount,
  OPTIONS_LIMIT,
  parseGallery,
  priceAfterDiscount,
} from "../../products.config";
import { ProductService } from "../../services/product.service";

// Add page (`products/add`) and edit page (`products/:id/edit`) in one component:
// the presence of the `id` route param decides the mode
@Component({
  selector: "app-product-form",
  imports: [
    DynamicForm,
    TranslatePipe,
    RouterLink,
    LucideArrowLeft,
    LucideLoaderCircle,
  ],
  templateUrl: "./product-form.html",
  styleUrl: "./product-form.css",
})
export class ProductForm {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly occasionService = inject(OccasionService);
  private readonly messageService = inject(MessageService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = this.route.snapshot.paramMap.get("id");
  readonly isEdit = this.id !== null;
  // Link back to the list, relative to this page's route
  readonly backLink = this.isEdit ? "../.." : "..";

  // Loads the product being edited; stays idle on the add page
  readonly product = rxResource({
    params: () => this.id ?? undefined,
    stream: ({ params: id }) =>
      this.productService
        .getProductById(id)
        .pipe(map((res) => res.payload.product)),
  });

  // Options of the category and occasion selects
  readonly categoryOptions = rxResource({
    stream: () =>
      this.categoryService
        .getCategories("", 1, OPTIONS_LIMIT)
        .pipe(map((res) => this.toOptions(res.payload.data))),
  });
  readonly occasionOptions = rxResource({
    stream: () =>
      this.occasionService
        .getOccasions("", 1, OPTIONS_LIMIT)
        .pipe(map((res) => this.toOptions(res.payload.data))),
  });

  // The form is shown only when everything it needs is loaded,
  // so it isn't rebuilt (and the user's input lost) when a request finishes late
  readonly isLoading = computed(
    () =>
      this.product.isLoading() ||
      this.categoryOptions.isLoading() ||
      this.occasionOptions.isLoading(),
  );

  readonly gallery = computed(() =>
    parseGallery(this.product.hasValue() ? this.product.value().gallery : null),
  );

  readonly saving = signal(false);

  readonly fields = computed(() =>
    this.buildFields(
      this.product.hasValue() ? this.product.value() : undefined,
      this.categoryOptions.value() ?? [],
      this.occasionOptions.value() ?? [],
    ),
  );

  // Upload the images first (if picked), then save the product with their URLs
  onSubmit(value: Record<string, unknown>): void {
    if (this.saving()) return;
    this.saving.set(true);

    forkJoin({
      cover: this.uploadImage(value["cover"]),
      gallery: this.uploadGallery(value["gallery"]),
    })
      .pipe(
        switchMap(({ cover, gallery }) =>
          this.save(this.toPayload(value, cover, gallery)),
        ),
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.onSaved());
  }

  // uploads the file, and returns the its URL as an Observable (or undefined if no valid file is provided).
  private uploadImage(file: unknown): Observable<string | undefined> {
    if (!(file instanceof File)) return of(undefined);

    return this.productService
      .uploadImage(file)
      .pipe(map((res) => res.payload.url));
  }

  // uploads all the gallery files in parallel, and returns their URLs (or undefined if none is picked)
  private uploadGallery(files: unknown): Observable<string[] | undefined> {
    if (!Array.isArray(files) || !files.length) return of(undefined);

    return forkJoin(files.map((file) => this.uploadImage(file))).pipe(
      map((urls) => urls.filter((url): url is string => !!url)),
    );
  }

  // converts the form values into a ProductPayload object
  private toPayload(
    value: Record<string, unknown>,
    cover?: string,
    gallery?: string[],
  ): ProductPayload {
    return {
      title: String(value["title"] ?? "").trim(),
      description: String(value["description"] ?? "").trim(),
      price: Number(value["price"]),
      stock: Number(value["stock"]),
      ...this.toDiscount(value["discount"]),
      categoryId: String(value["categoryId"]),
      occasionIds: [String(value["occasionId"])],
      ...(cover ? { cover } : {}),
      ...(gallery?.length ? { gallery } : {}),
    };
  }

  // The discount in the form is a fixed amount off the price
  private toDiscount(
    discount: unknown,
  ): Pick<ProductPayload, "discountType" | "discountValue"> {
    const amount = Number(discount || 0);
    if (amount > 0) return { discountType: "FIXED", discountValue: amount };

    // On the edit page an emptied discount removes the old one
    return this.isEdit ? { discountType: null, discountValue: null } : {};
  }

  // send the API request
  private save(payload: ProductPayload) {
    return this.id
      ? this.productService.updateProduct(payload, this.id)
      : this.productService.addProduct(payload);
  }

  // displays a success toast message (added or updated), then navigates the user back to the previous page
  private onSaved(): void {
    this.messageService.add({
      severity: "success",
      summary: this.translate.instant("dashboard.products.messages.success"),
      detail: this.translate.instant(
        this.isEdit
          ? "dashboard.products.messages.updated"
          : "dashboard.products.messages.added",
      ),
    });
    this.router.navigate([this.backLink], { relativeTo: this.route });
  }

  private toOptions(items: { id: string; title: string }[]): DynamicFieldOption[] {
    return items.map((item) => ({ label: item.title, value: item.id }));
  }

  private buildFields(
    product: Product | undefined,
    categories: DynamicFieldOption[],
    occasions: DynamicFieldOption[],
  ): DynamicField[] {
    return [
      {
        name: "title",
        id: "title",
        type: "text",
        label: "dashboard.form.products.title",
        placeholder: "dashboard.form.products.enter-title",
        defaultValue: product?.title, // On the edit page the form is prefilled
        validators: { required: true },
        span: 12,
      },
      {
        name: "description",
        id: "description",
        type: "textarea",
        label: "dashboard.form.products.description",
        placeholder: "dashboard.form.products.enter-description",
        defaultValue: product?.description,
        rows: 4,
        validators: { required: true },
        span: 12,
      },
      {
        name: "price",
        id: "price",
        type: "number",
        label: "dashboard.form.products.price",
        placeholder: "dashboard.form.products.price-placeholder",
        defaultValue: product ? Number(product.price) : null,
        validators: { required: true, min: 0 },
        span: 4,
      },
      {
        name: "discount",
        id: "discount",
        type: "number",
        label: "dashboard.form.products.discount",
        placeholder: "dashboard.form.products.discount-placeholder",
        defaultValue: discountAmount(product),
        validators: { min: 0 },
        span: 4,
      },
      {
        name: "priceAfterDiscount",
        id: "priceAfterDiscount",
        type: "number",
        label: "dashboard.form.products.price-after-discount",
        placeholder: "dashboard.form.products.discount-placeholder",
        readonly: true,
        // Recalculated live while the user types the price or the discount
        compute: (values) => priceAfterDiscount(values["price"], values["discount"]),
        span: 4,
      },
      {
        name: "stock",
        id: "stock",
        type: "number",
        label: "dashboard.form.products.quantity",
        placeholder: "dashboard.form.products.quantity-placeholder",
        defaultValue: product?.stock,
        validators: { required: true, min: 0 },
        span: 12,
      },
      {
        name: "cover",
        id: "cover",
        type: "file",
        label: "dashboard.form.products.product-cover",
        helperText: this.isEdit
          ? "dashboard.form.products.keep-image"
          : "dashboard.form.products.helper-text",
        fileConfig: { multiple: false }, // only one image at once
        validators: { required: !this.isEdit }, // on the edit page new images are optional
        span: 6,
      },
      {
        name: "gallery",
        id: "gallery",
        type: "file",
        label: "dashboard.form.products.product-gallery",
        helperText: this.isEdit
          ? "dashboard.form.products.keep-gallery"
          : "dashboard.form.products.helper-text",
        fileConfig: { multiple: true },
        validators: { required: !this.isEdit },
        span: 6,
      },
      {
        name: "categoryId",
        id: "categoryId",
        type: "select",
        label: "dashboard.form.products.category",
        placeholder: "dashboard.form.products.select-option",
        defaultValue: product?.categoryId,
        options: categories,
        validators: { required: true },
        span: 12,
      },
      {
        name: "occasionId",
        id: "occasionId",
        type: "select",
        label: "dashboard.form.products.occasion",
        placeholder: "dashboard.form.products.select-option",
        // The API allows many occasions per product; the design picks one
        defaultValue: product?.occasions?.[0]?.occasionId,
        options: occasions,
        validators: { required: true },
        span: 12,
      },
    ];
  }
}
