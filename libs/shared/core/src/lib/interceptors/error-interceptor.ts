import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { Router } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { catchError, throwError } from "rxjs";
import { Session } from "../services/session";
import { AUTH_PATHS } from "../constants/auth-paths";

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const messageService = inject(MessageService);
  const session = inject(Session);
  const router = inject(Router);
  const isAuthPage = AUTH_PATHS.some((path: string) =>
    router.url.startsWith(path),
  );

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      // if unauthorized (token expired) log the user out and redirect to /login
      // (skipped on auth pages: a wrong password can also return 401)
      if (err.status === 401 && !isAuthPage) {
        session.clear();
        router.navigateByUrl("/login");
      }

      // server errors inside the dashboard open its server-error page
      if (err.status >= 500 && router.url.startsWith("/dashboard")) {
        router.navigateByUrl("/dashboard/server-error");
      }

      messageService.add({
        severity: "error",
        detail: err.error?.message ?? "Something went wrong!",
      });

      return throwError(() => err);
    }),
  );
};
