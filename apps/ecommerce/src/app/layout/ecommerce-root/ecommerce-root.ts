import { Component, inject, OnInit } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { Store } from "@ngrx/store";
import { Session } from "@rose-app/core";
import { CartActions } from "../../features/cart/store/cart.actions";

// Root of every ecommerce page (the toast and spinner live in the App of the shell / standalone ecommerce).
@Component({
  selector: "app-ecommerce-root",
  imports: [RouterOutlet],
  template: ` <router-outlet /> `,
})
export class EcommerceRoot implements OnInit {
  private readonly store = inject(Store);
  private readonly session = inject(Session);

  ngOnInit(): void {
    // Load cart once on app boot so the Navbar badge reflects real state
    // for authenticated users without requiring a visit to /cart first.
    if (this.session.hasToken()) {
      this.store.dispatch(CartActions.loadCart());
    }
  }
}
