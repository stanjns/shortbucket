import { Schema } from "effect";

export class ObjectStorageError extends Schema.TaggedError<ObjectStorageError>()(
  "ObjectStorageError",
  {},
  { httpApiStatus: 500 },
) {}
