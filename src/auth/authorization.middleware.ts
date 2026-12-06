import { Effect, Layer, Redacted } from "effect";
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api";
import { AppConfig } from "../config/config.service.js";
import { Unauthorized } from "./authorization.errors.js";

const constantTimeEqual = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
};

export class Authorization extends HttpApiMiddleware.Service<Authorization>()(
  "shortbucket/authorization",
  {
    security: { bearer: HttpApiSecurity.bearer },
    error: Unauthorized,
  },
) {}

export const AuthorizationLive = Layer.effect(
  Authorization,
  Effect.gen(function* () {
    const { apiKey } = yield* AppConfig;

    return Authorization.of({
      bearer: (httpEffect, { credential }) =>
        Effect.gen(function* () {
          const encoder = new TextEncoder();
          const [given, expected] = yield* Effect.promise(() =>
            Promise.all([
              crypto.subtle.digest("SHA-256", encoder.encode(Redacted.value(credential))),
              crypto.subtle.digest("SHA-256", encoder.encode(Redacted.value(apiKey))),
            ]),
          );

          if (!constantTimeEqual(new Uint8Array(given), new Uint8Array(expected))) {
            return yield* new Unauthorized();
          }

          return yield* httpEffect;
        }),
    });
  }),
);
