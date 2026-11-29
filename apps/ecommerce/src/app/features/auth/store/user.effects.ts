import { inject } from "@angular/core";
import { AuthService } from "@nabdelfattah/ngx-iam-auth";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { catchError, EMPTY, map, of, switchMap, tap } from "rxjs";
import { userActions } from "./user.actions";
import { Session } from "@rose-app/core";
import { MessageService } from "@openng/optimus-ui/api";
import { Router } from "@angular/router";

// send the request
export const registerUser = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) => {
    return actions$.pipe(
      ofType(userActions.register),
      switchMap(({ payload }) =>
        authService.register(payload).pipe(
          map((user) => {
            return userActions.registerSuccessfully({ user });
          }),
          catchError((err) =>
            of(
              userActions.registerFailed({
                error:
                  err?.error?.message ?? err?.message ?? "Registration failed",
              }),
            ),
          ),
        ),
      ),
    );
  },
  { functional: true },
);

// Verify Email
export const verifyUserEmail = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) =>
    actions$.pipe(
      ofType(userActions.verifyEmail),
      switchMap(({ payload }) =>
        authService.verifyEmail(payload).pipe(
          switchMap((response) =>
            response.status
              ? of(userActions.verifyEmailSuccessfully())
              : of(
                  userActions.verifyEmailFailed({
                    error:
                      response.message || "Failed to send verification code",
                  }),
                ),
          ),
          catchError((err) =>
            of(
              userActions.verifyEmailFailed({
                error:
                  err?.error?.message ??
                  err?.message ??
                  "Failed to send verification code",
              }),
            ),
          ),
        ),
      ),
    ),
  { functional: true },
);
// Confirm Email
export const confirmUserEmail = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) =>
    actions$.pipe(
      ofType(userActions.confirmEmail),
      switchMap(({ payload }) =>
        authService.confirmEmail(payload).pipe(
          switchMap((response) =>
            response.status
              ? of(userActions.confirmEmailSuccessfully())
              : of(
                  userActions.confirmEmailFailed({
                    error: response.message || "Invalid verification code",
                  }),
                ),
          ),
          catchError((err) =>
            of(
              userActions.confirmEmailFailed({
                error:
                  err?.error?.message ??
                  err?.message ??
                  "Failed to verify code",
              }),
            ),
          ),
        ),
      ),
    ),
  { functional: true },
);

// Forgot Password
export const forgetUserPassword = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) =>
    actions$.pipe(
      ofType(userActions.forgetPassword),
      switchMap(({ payload }) =>
        authService.forgetPassword(payload).pipe(
          map((response) =>
            response.status
              ? userActions.forgetPasswordSuccessfully()
              : userActions.forgetPasswordFailed({
                  error: response.message || "Failed to send reset link",
                }),
          ),
          catchError((err) =>
            of(
              userActions.forgetPasswordFailed({
                error:
                  err?.error?.message ??
                  err?.message ??
                  "Failed to send reset link",
              }),
            ),
          ),
        ),
      ),
    ),
  { functional: true },
);

// Reset Password
export const resetUserPassword = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) =>
    actions$.pipe(
      ofType(userActions.resetPassword),
      switchMap(({ payload }) =>
        authService.resetPassword(payload).pipe(
          map((response) =>
            response.status
              ? userActions.resetPasswordSuccessfully()
              : userActions.resetPasswordFailed({
                  error: response.message || "Failed to reset password",
                }),
          ),
          catchError((err) =>
            of(
              userActions.resetPasswordFailed({
                error:
                  err?.error?.message ??
                  err?.message ??
                  "Failed to reset password",
              }),
            ),
          ),
        ),
      ),
    ),
  { functional: true },
);

// send the request
export const logUserIn = createEffect(
  (actions$ = inject(Actions), authService = inject(AuthService)) => {
    return actions$.pipe(
      ofType(userActions.login),
      switchMap(({ payload, rememberMe }) =>
        authService.login(payload).pipe(
          map((user) => {
            return userActions.loginSuccessfully({ user, rememberMe });
          }),
          catchError((err) =>
            of(
              userActions.loginFailed({
                error: err?.error?.message ?? err?.message ?? "Login failed",
              }),
            ),
          ),
        ),
      ),
    );
  },
  { functional: true },
);

// set the token and redirect the user
export const loginRedirect = createEffect(
  (
    actions$ = inject(Actions),
    router = inject(Router),
    messageService = inject(MessageService),
    session = inject(Session),
  ) =>
    actions$.pipe(
      ofType(userActions.loginSuccessfully),
      tap(({ user, rememberMe }) => {
        session.save(user, rememberMe);
        messageService.add({
          severity: "success",
          detail: "Logged in successfully!",
        });
        router.navigate(["/"]);
      }),
    ),
  { functional: true, dispatch: false },
);

// clear the saved session and send the user to login
export const logout = createEffect(
  (
    actions$ = inject(Actions),
    router = inject(Router),
    session = inject(Session),
  ) =>
    actions$.pipe(
      ofType(userActions.logout),
      tap(() => {
        session.clear();
        router.navigate(["/login"]);
      }),
    ),
  { functional: true, dispatch: false },
);

// restore the saved user once when ecommerce loads, so a refresh doesn't empty the store
export const restoreSession = createEffect(
  (session = inject(Session)) => {
    const user = session.getUser();
    return user ? of(userActions.restoreSession({ user })) : EMPTY;
  },
  { functional: true },
);
