import { Context, Layer, type Redacted } from "effect";
import { decodeConfig, type AppConfigOptions } from "./config.schema.js";

export class AppConfig extends Context.Service<
  AppConfig,
  {
    readonly apiKey: Redacted.Redacted;
    readonly s3: {
      readonly endpoint: string;
      readonly region: string;
      readonly bucket: string;
      readonly accessKeyId: string;
      readonly secretAccessKey: Redacted.Redacted;
    };
  }
>()("shortbucket/config") {}

export const makeAppConfigLayer = (options: AppConfigOptions) =>
  Layer.succeed(AppConfig, AppConfig.of(decodeConfig(options)));
