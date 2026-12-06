import { Result, Schema, SchemaIssue } from "effect";

export interface AppConfigOptions {
  /**
   * Secret that clients send as `Authorization: Bearer <apiKey>`. Must not be empty.
   */
  readonly apiKey: string;
  readonly s3: {
    /**
     * S3 API endpoint: origin only, without the bucket name.
     * @example "https://<account-id>.r2.cloudflarestorage.com" // Cloudflare R2
     * @example "https://s3.eu-west-1.amazonaws.com" // AWS S3
     */
    readonly endpoint: string;
    /**
     * Signing region. Must match what the server expects.
     * @example "auto" // Cloudflare R2
     * @example "eu-west-1" // AWS S3
     */
    readonly region: string;
    /** Name of the bucket. */
    readonly bucket: string;
    /** Access key id. */
    readonly accessKeyId: string;
    /** Secret access key. */
    readonly secretAccessKey: string;
  };
}

const NonBlank = Schema.String.check(Schema.isPattern(/\S/, { message: "must not be empty" }));

const Endpoint = NonBlank.check(
  Schema.makeFilter((value: string) => {
    const url = URL.parse(value);
    if (url === null || (url.protocol !== "https:" && url.protocol !== "http:")) {
      return "must be an http(s) URL";
    }
    return url.pathname === "/" ? true : "must not include a path (put the bucket in s3.bucket)";
  }),
);

const ConfigSchema = Schema.Struct({
  apiKey: Schema.RedactedFromValue(NonBlank),
  s3: Schema.Struct({
    endpoint: Endpoint,
    region: NonBlank,
    bucket: NonBlank,
    accessKeyId: NonBlank,
    secretAccessKey: Schema.RedactedFromValue(NonBlank),
  }),
});

const decodeConfigResult = Schema.decodeUnknownResult(ConfigSchema, { errors: "all" });
const formatIssues = SchemaIssue.makeFormatterStandardSchemaV1();

/**
 * Decodes and validates the options. Throws a plain `Error` that lists every
 * problem as `path: message`, so the details survive runtimes (like workerd)
 * that only print `name` and `message` for uncaught errors.
 */
export const decodeConfig = (options: unknown) => {
  const result = decodeConfigResult(options);
  if (Result.isFailure(result)) {
    const problems = formatIssues(result.failure.issue).issues.map(
      ({ path, message }) => `  ${(path ?? []).map(String).join(".")}: ${message}`,
    );
    throw new Error(`Invalid shortbucket config:\n${problems.join("\n")}`);
  }
  return result.success;
};
