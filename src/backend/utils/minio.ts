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

export function getS3Client(): S3Client {
  const client = globalForMinio.s3;
  if (!client || typeof client.send !== "function") {
    const nextClient = createClient();
    globalForMinio.s3 = nextClient;
    return nextClient;
  }
  return client;
}

export function getBucket(): string {
  const bucket = process.env.MINIO_BUCKET;
  if (!bucket) throw new Error("MINIO_BUCKET environment variable is not set");
  return bucket;
}
