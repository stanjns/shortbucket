import { AwsClient } from "aws4fetch";
import { Context, Effect, Layer, Redacted } from "effect";
import { AppConfig } from "../config/config.service.js";
import { ObjectStorageError } from "./object-storage.errors.js";

export class ObjectStorage extends Context.Service<
  ObjectStorage,
  {
    exists(key: string): Effect.Effect<boolean, ObjectStorageError>;
    presignPut(key: string, expiresInSeconds: number): Effect.Effect<string, ObjectStorageError>;
  }
>()("shortbucket/object-storage") {}

export const ObjectStorageLive = Layer.effect(
  ObjectStorage,
  Effect.gen(function* () {
    const { s3 } = yield* AppConfig;
    const client = new AwsClient({
      accessKeyId: s3.accessKeyId,
      secretAccessKey: Redacted.value(s3.secretAccessKey),
      service: "s3",
      region: s3.region,
    });

    const objectUrl = (key: string) =>
      new URL(`${s3.endpoint.replace(/\/$/, "")}/${s3.bucket}/${key}`);

    return ObjectStorage.of({
      exists: (key) =>
        Effect.tryPromise({
          try: () => client.fetch(objectUrl(key), { method: "HEAD" }),
          catch: () => new ObjectStorageError(),
        }).pipe(
          Effect.flatMap((response) =>
            response.ok
              ? Effect.succeed(true)
              : response.status === 404
                ? Effect.succeed(false)
                : Effect.fail(new ObjectStorageError()),
          ),
        ),
      presignPut: (key, expiresInSeconds) =>
        Effect.tryPromise({
          try: async () => {
            const url = objectUrl(key);
            url.searchParams.set("X-Amz-Expires", String(expiresInSeconds));
            const signed = await client.sign(url, {
              method: "PUT",
              headers: { "If-None-Match": "*" },
              aws: { signQuery: true },
            });
            return signed.url;
          },
          catch: () => new ObjectStorageError(),
        }),
    });
  }),
);
