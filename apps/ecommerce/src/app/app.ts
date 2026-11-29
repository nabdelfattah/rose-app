import { Component } from "@angular/core";
import { RouterModule } from "@angular/router";
import { Toast } from "@openng/optimus-ui/toast";
import { NgxSpinnerComponent } from "ngx-spinner";

// Only rendered when ecommerce runs standalone; inside the shell, the shell's App hosts the toast and spinner.
@Component({
  imports: [RouterModule, Toast, NgxSpinnerComponent],
  selector: "app-root",
  templateUrl: "./app.html",
  styleUrl: "./app.css",
})
export class App {
  protected title = "ecommerce";
}
