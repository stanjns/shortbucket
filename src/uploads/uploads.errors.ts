import { Schema } from "effect";

export class CapturedInFuture extends Schema.TaggedError<CapturedInFuture>()(
  "CapturedInFuture",
  {},
  { httpApiStatus: 422 },
) {}

export class InvalidDate extends Schema.TaggedError<InvalidDate>()(
  "InvalidDate",
  {},
  { httpApiStatus: 400 },
) {}

export class InvalidFilename extends Schema.TaggedError<InvalidFilename>()(
  "InvalidFilename",
  {},
  { httpApiStatus: 400 },
) {}

export class AlreadyUploaded extends Schema.TaggedError<AlreadyUploaded>()(
  "AlreadyUploaded",
  {},
  { httpApiStatus: 409 },
) {}
