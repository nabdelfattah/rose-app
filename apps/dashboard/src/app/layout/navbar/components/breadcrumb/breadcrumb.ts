import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { MenuItem } from "@openng/optimus-ui/api";
import { BreadcrumbModule } from "@openng/optimus-ui/breadcrumb";
import { BreadcrumbService } from "../../services/breadcrumb.service";

@Component({
  selector: "app-breadcrumb",
  imports: [BreadcrumbModule],
  templateUrl: "./breadcrumb.html",
  styleUrl: "./breadcrumb.css",
})
export class Breadcrumb {
  private readonly breadcrumb = inject(BreadcrumbService);

  private readonly box = viewChild.required<ElementRef<HTMLElement>>("box");
  private readonly measure = viewChild.required<ElementRef<HTMLElement>>("measure");

  readonly items = this.breadcrumb.items;

  // True when the full trail is wider than the space available
  readonly collapsed = signal(false);

  // When collapsed, the trail becomes "… › current page", where "…" links to the previous page
  readonly visibleItems = computed<MenuItem[]>(() => {
    const all = this.items();
    if (!this.collapsed() || all.length < 2) return all;

    const previous = all[all.length - 2];
    return [
      { ...previous, label: "…", title: previous.label },
      all[all.length - 1],
    ];
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // The hidden full-length copy is compared with the visible box. It is re-checked
    // when the box resizes and when the trail itself changes size (navigation, language).
    afterNextRender(() => {
      const box = this.box().nativeElement;
      const measure = this.measure().nativeElement;
      const check = () => this.collapsed.set(measure.offsetWidth > box.clientWidth);

      const observer = new ResizeObserver(check);
      observer.observe(box);
      observer.observe(measure);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
