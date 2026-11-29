import { errorInterceptor, headerInterceptor } from "@rose-app/core";
import {
  ApplicationConfig,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from "@angular/core";

import { provideRouter, withComponentInputBinding } from "@angular/router";
import { appRoutes } from "./app.routes";
import {
  provideClientHydration,
  withEventReplay,
} from "@angular/platform-browser";
import { provideStore } from "@ngrx/store";
import { provideStoreDevtools } from "@ngrx/store-devtools";
import { provideTranslateService } from "@ngx-translate/core";
import { provideTranslateHttpLoader } from "@ngx-translate/http-loader";
import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { MessageService } from "@openng/optimus-ui/api";
import {
  ngxSpinnerInterceptor,
  provideNgxSpinnerHttpConfig,
} from "ngx-spinner";

// Only used when ecommerce runs standalone; inside the shell, the shell's app.config is used instead.
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withInterceptors([
        headerInterceptor,
        errorInterceptor,
        ngxSpinnerInterceptor,
      ]),
    ),
    provideNgxSpinnerHttpConfig({ spinner: { type: "ball-scale-multiple" } }),
    // errorInterceptor and the effects inject it (not providedIn root)
    MessageService,
    provideClientHydration(withEventReplay()),
    provideBrowserGlobalErrorListeners(),
    provideRouter(appRoutes, withComponentInputBinding()),
    provideStore(),
    provideStoreDevtools({ maxAge: 25, logOnly: !isDevMode() }),
    provideTranslateService({
      loader: provideTranslateHttpLoader({
        prefix: "http://localhost:4200/i18n/",
        suffix: ".json",
      }),
      fallbackLang: "en",
      lang: "en",
    }),
  ],
};
