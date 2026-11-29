import { Component } from "@angular/core";
import { RouterModule } from "@angular/router";
import { Toast } from "@openng/optimus-ui/toast";
import { NgxSpinnerComponent } from "ngx-spinner";

@Component({
  imports: [RouterModule, Toast, NgxSpinnerComponent],
  selector: "app-root",
  templateUrl: "./app.html",
  styleUrl: "./app.css",
})
export class App {
  protected title = "shell";
}
