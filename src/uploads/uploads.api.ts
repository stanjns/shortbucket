import { Effect, Schema } from "effect";
import {
  HttpApi,
  HttpApiBuilder,
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiMiddleware,
} from "effect/http-api";
import { Authorization } from "../auth/authorization.middleware.js";
import {
  AlreadyUploaded,
  CapturedInFuture,
  InvalidDate,
  InvalidFilename,
} from "./uploads.errors.js";
import { UploadLink } from "./uploads.schema.js";
import { Uploads } from "./uploads.service.js";

export class UploadsApiGroup extends HttpApiGroup.make("uploads")
  .add(
    HttpApiEndpoint.post("requestUpload", "/uploads", {
      payload: Schema.Struct({
        filename: Schema.String,
        extension: Schema.String,
        capturedAt: Schema.DateTimeUtc,
      }),
      success: UploadLink,
      error: [CapturedInFuture, AlreadyUploaded, InvalidDate, InvalidFilename],
    }),
  )
  .middleware(Authorization)
  .middleware(HttpApiMiddleware.ProblemDetails) {}

export class Api extends HttpApi.make("shortbucket").add(UploadsApiGroup) {}

export const UploadsApiGroupLive = HttpApiBuilder.group(
  Api,
  "uploads",
  Effect.fn(function* (handlers) {
    const uploads = yield* Uploads;

    return handlers.handle("requestUpload", ({ payload }) => {
      return uploads.request(payload.filename, payload.extension, payload.capturedAt);
    });
  }),
);
