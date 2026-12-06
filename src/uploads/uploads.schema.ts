import { DateTime, Schema } from "effect";

const extensions = ["heic", "heif", "jpg", "jpeg", "png", "dng", "mov", "mp4", "m4v"];

export const Filename = Schema.String.check(
  Schema.isMaxLength(200),
  Schema.isPattern(/^[A-Za-z0-9_-]+$/),
).pipe(Schema.brand("Filename"));

export type Filename = typeof Filename.Type;

export const Extension = Schema.String.check(
  Schema.makeFilter((extension: string) =>
    extensions.includes(extension.toLowerCase())
      ? true
      : "Extension must be an iPhone photo/video extension",
  ),
).pipe(Schema.brand("Extension"));

export type Extension = typeof Extension.Type;

export const CapturedAt = Schema.DateTimeUtc.check(
  Schema.makeFilter((capturedAt: DateTime.Utc) =>
    DateTime.toEpochMillis(capturedAt) < 0 ? "capturedAt cannot be before 1970" : true,
  ),
);

export class UploadLink extends Schema.Class<UploadLink>("shortbucket/UploadLink")({
  url: Schema.String,
}) {}
