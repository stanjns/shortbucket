import { makeHandler } from "shortbucket";

const handler = makeHandler({
  config: {
    apiKey: "",
    s3: {
      endpoint: "",
      region: "",
      bucket: "",
      accessKeyId: "",
      secretAccessKey: "",
    },
  },
});

export default {
  fetch: handler,
};
