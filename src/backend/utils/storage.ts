import {
  PutObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  GetObjectCommand,
  NoSuchKey,
} from "@aws-sdk/client-s3";
import { getS3Client, getBucket } from "./minio";

function getContentType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase();
  const map: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    svg: "image/svg+xml",
    avif: "image/avif",
  };
  return map[ext ?? ""] ?? "application/octet-stream";
}

export async function writeFile(key: string, buffer: Buffer) {
  const bucket = getBucket();
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: getContentType(key),
    })
  );
}

export async function listFiles(prefix?: string, extensionFilter?: Set<string>) {
  const bucket = getBucket();
  const files: Array<{
    name: string;
    path: string;
    size: number;
    mtimeMs: number;
  }> = [];
  let continuationToken: string | undefined;

  do {
    const { Contents, IsTruncated, NextContinuationToken } = await getS3Client().send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      })
    );

    if (Contents) {
      files.push(
        ...Contents.map((obj) => {
          const name = obj.Key ?? "";
          const ext = "." + name.split(".").pop()?.toLowerCase();

          if (extensionFilter && !extensionFilter.has(ext)) return null;

          return {
            name,
            path: name,
            size: obj.Size ?? 0,
            mtimeMs: obj.LastModified?.getTime() ?? 0,
          };
        }).filter((f): f is NonNullable<typeof f> => Boolean(f))
      );
    }

    continuationToken = IsTruncated ? NextContinuationToken : undefined;
  } while (continuationToken);

  return files;
}

export async function deleteFile(key: string) {
  const bucket = getBucket();
  await getS3Client().send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export async function getFile(key: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  const bucket = getBucket();
  try {
    const { Body, ContentType } = await getS3Client().send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    if (!Body) return null;

    const bytes = await Body.transformToByteArray();
    return {
      buffer: Buffer.from(bytes),
      contentType: ContentType ?? getContentType(key),
    };
  } catch (err) {
    if (err instanceof NoSuchKey) return null;
    throw err;
  }
}
