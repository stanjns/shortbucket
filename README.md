# shortbucket

A fetch handler that hands out presigned S3 upload links for iPhone photos and
videos. Built to be called from an Apple Shortcut, and works with any
S3-compatible storage (Cloudflare R2, AWS S3).

## Install

```sh
pnpm add shortbucket
```

## Usage

```js
import { makeHandler } from "shortbucket";

export default {
  fetch: makeHandler({
    config: {
      apiKey: "a-long-random-secret",
      s3: {
        endpoint: "https://<account-id>.r2.cloudflarestorage.com",
        region: "auto",
        bucket: "my-bucket",
        accessKeyId: "...",
        secretAccessKey: "...",
      },
    },
  }),
};
```

`makeHandler` returns a standard `(Request) => Promise<Response>`, so it runs
on Cloudflare Workers, Deno, Bun and Node. It throws at startup if the config
is invalid, listing every bad field.

## API

The OpenAPI spec and interactive docs are off by default. Pass `openapi: true` to serve the spec at `/openapi.json`, and `docs: true` to serve interactive docs at `/docs`.

### `POST /uploads`

Send `Authorization: Bearer <apiKey>` and a JSON body:

```json
{ "filename": "IMG_1234", "extension": "heic", "capturedAt": "2026-03-05T10:20:30Z" }
```

You get back a presigned URL, valid for 60 seconds:

```json
{ "url": "https://.../2026/03/05/IMG_1234.heic?X-Amz-..." }
```

Then upload the file straight to storage. The `If-None-Match: *` header is
part of the signature, so it must be sent:

```sh
curl -X PUT "<url>" -H "If-None-Match: *" --data-binary @IMG_1234.heic
```

| Status | Meaning |
| --- | --- |
| 401 | Missing or wrong API key |
| 400 | Invalid filename, extension or date |
| 409 | That file was already uploaded |
| 422 | `capturedAt` is in the future |

## Config

| Field | Description | Example |
| --- | --- | --- |
| `apiKey` | Secret clients send as the bearer token | |
| `s3.endpoint` | S3 API origin, without the bucket | `https://<account-id>.r2.cloudflarestorage.com` |
| `s3.region` | Signing region the server expects | `auto` (R2), `eu-west-1` (AWS) |
| `s3.bucket` | Bucket name | `my-bucket` |
| `s3.accessKeyId` | Access key id | |
| `s3.secretAccessKey` | Secret access key | |

Optional `makeHandler` options: `docs`, `openapi`, `includeErrorDetails`.
