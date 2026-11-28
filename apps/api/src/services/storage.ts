import {
  CreateBucketCommand,
  HeadBucketCommand,
  S3Client
} from "@aws-sdk/client-s3";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "../config";

const s3 = new S3Client({
  endpoint: config.S3_ENDPOINT,
  region: config.S3_REGION,
  forcePathStyle: config.S3_FORCE_PATH_STYLE,
  credentials: {
    accessKeyId: config.S3_ACCESS_KEY,
    secretAccessKey: config.S3_SECRET_KEY
  }
});

const publicSigner = new S3Client({
  endpoint: config.S3_PUBLIC_ENDPOINT,
  region: config.S3_REGION,
  forcePathStyle: config.S3_FORCE_PATH_STYLE,
  credentials: {
    accessKeyId: config.S3_ACCESS_KEY,
    secretAccessKey: config.S3_SECRET_KEY
  }
});

export async function ensureBucket(): Promise<void> {
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    try {
      await s3.send(new HeadBucketCommand({ Bucket: config.S3_BUCKET }));
      return;
    } catch (error) {
      if (attempt === 10) throw error;
      try {
        await s3.send(new CreateBucketCommand({ Bucket: config.S3_BUCKET }));
        return;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }
}

export function createDownloadUrl(storageKey: string): Promise<string> {
  return getSignedUrl(publicSigner, new GetObjectCommand({
    Bucket: config.S3_BUCKET,
    Key: storageKey
  }), { expiresIn: 600 });
}
