import { Layer } from "effect";
import { HttpApiBuilder, HttpApiMiddleware, HttpApiScalar } from "effect/http-api";
import { HttpRouter, HttpServer } from "effect/http";
import { AuthorizationLive } from "./auth/authorization.middleware.js";
import { Api, UploadsApiGroupLive } from "./uploads/uploads.api.js";
import { UploadsLive } from "./uploads/uploads.service.js";
import { ObjectStorageLive } from "./object-storage/object-storage.service.js";
import { makeAppConfigLayer } from "./config/config.service.js";
import type { AppConfigOptions } from "./config/config.schema.js";

export type { AppConfigOptions };

export interface MakeHandlerOptions {
  readonly config: AppConfigOptions;
  /**
   * Scalar API docs. `true` serves them at `/docs`; pass `{ path }` to choose another path.
   * @default false
   */
  readonly docs?: boolean | { readonly path: `/${string}` };
  /**
   * OpenAPI spec. `true` serves it at `/openapi.json`; pass `{ path }` to choose another path.
   * @default false
   */
  readonly openapi?: boolean | { readonly path: `/${string}` };
  /**
   * Include error details in problem+json responses.
   * @default false
   */
  readonly includeErrorDetails?: boolean;
}

/** A web-standard fetch handler: takes a `Request`, resolves to a `Response`. */
export type Handler = (request: Request) => Promise<Response>;

/**
 * Creates the uploads API as a web-standard fetch handler.
 *
 * Works anywhere that speaks `Request`/`Response` (Cloudflare Workers, Deno,
 * Bun, Node 18+). The app is built once, when `makeHandler` is called, so
 * create it once and reuse the returned handler across requests.
 *
 * Routes: the uploads API (bearer-authenticated with `config.apiKey`), plus
 * the OpenAPI spec and Scalar docs, each only if enabled via `openapi` and `docs`.
 *
 * @example
 * ```ts
 * const handler = makeHandler({
 *   config: {
 *     apiKey: "secret",
 *     s3: { endpoint, region, bucket, accessKeyId, secretAccessKey },
 *   },
 * });
 *
 * export default { fetch: handler };
 * ```
 */
export const makeHandler = (options: MakeHandlerOptions): Handler => {
  const { config, docs = false, openapi = false, includeErrorDetails = false } = options;

  const openapiPath =
    openapi === false ? undefined : openapi === true ? "/openapi.json" : openapi.path;

  const ApiLive = HttpApiBuilder.layer(Api, openapiPath === undefined ? {} : { openapiPath }).pipe(
    Layer.provide(UploadsApiGroupLive),
    Layer.provide(AuthorizationLive),
    Layer.provide(
      HttpApiMiddleware.layerProblemDetails({
        includeDetails: includeErrorDetails,
      }),
    ),
  );

  const docsPath = docs === false ? undefined : docs === true ? "/docs" : docs.path;

  const AppLive =
    docsPath === undefined
      ? ApiLive
      : Layer.mergeAll(ApiLive, HttpApiScalar.layer(Api, { path: docsPath }));

  const { handler } = HttpRouter.toWebHandler(
    AppLive.pipe(
      Layer.provide(UploadsLive),
      Layer.provide(ObjectStorageLive),
      Layer.provide(makeAppConfigLayer(config)),
      Layer.provide(HttpServer.layerServices),
    ),
  );

  return (request) => handler(request);
};
