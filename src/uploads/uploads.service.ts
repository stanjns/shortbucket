import { Context, DateTime, Effect, Layer, Schema } from "effect";
import {
  AlreadyUploaded,
  CapturedInFuture,
  InvalidDate,
  InvalidFilename,
} from "./uploads.errors.js";
import { CapturedAt, Extension, Filename, UploadLink } from "./uploads.schema.js";
import { ObjectStorage } from "../object-storage/object-storage.service.js";

export class Uploads extends Context.Service<
  Uploads,
  {
    request(
      filename: string,
      extension: string,
      capturedAt: DateTime.Utc,
    ): Effect.Effect<
      UploadLink,
      CapturedInFuture | AlreadyUploaded | InvalidDate | InvalidFilename
    >;
  }
>()("shortbucket/uploads") {}

export const UploadsLive = Layer.effect(
  Uploads,
  Effect.gen(function* () {
    const objectStorage = yield* ObjectStorage;

    return Uploads.of({
      request: (filename, extension, capturedAt) =>
        Effect.gen(function* () {
          if (!Schema.is(Filename)(filename)) {
            return yield* new InvalidFilename();
          }

          if (!Schema.is(Extension)(extension)) {
            return yield* new InvalidFilename();
          }

          if (!Schema.is(CapturedAt)(capturedAt)) {
            return yield* new InvalidDate();
          }

          const now = yield* DateTime.now;

          if (DateTime.isGreaterThan(capturedAt, now)) {
            return yield* new CapturedInFuture();
          }

          const { year, month, day } = DateTime.toPartsUtc(capturedAt);

          const key = `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${filename}.${extension}`;

          const exists = yield* objectStorage.exists(key).pipe(Effect.orDie);

          if (exists) {
            return yield* new AlreadyUploaded();
          }

          const url = yield* objectStorage.presignPut(key, 60).pipe(Effect.orDie);

          return new UploadLink({ url });
        }),
    });
  }),
);
