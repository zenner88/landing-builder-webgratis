import { S3Client } from "@aws-sdk/client-s3";

const globalForMinio = globalThis as unknown as {
  s3: S3Client | undefined;
};

function createClient(): S3Client {
  const endpoint = process.env.MINIO_ENDPOINT;
  const accessKey = process.env.MINIO_ACCESS_KEY;
  const secretKey = process.env.MINIO_SECRET_KEY;

  if (!endpoint || !accessKey || !secretKey) {
    throw new Error("MINIO_ENDPOINT, MINIO_ACCESS_KEY, and MINIO_SECRET_KEY must be set");
  }

  return new S3Client({
    endpoint,
    region: "auto",
    credentials: {
      accessKeyId: accessKey,
      secretAccessKey: secretKey,
    },
    forcePathStyle: true,
  });
}

function getClient(): S3Client {
  if (!globalForMinio.s3) {
    globalForMinio.s3 = createClient();
  }
  return globalForMinio.s3;
}

export const s3 = new Proxy({} as S3Client, {
  get(_target, prop, receiver) {
    const client = getClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export function getBucket(): string {
  const bucket = process.env.MINIO_BUCKET;
  if (!bucket) throw new Error("MINIO_BUCKET environment variable is not set");
  return bucket;
}
