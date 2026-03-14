import { S3Event } from 'aws-lambda';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';
import { extractExif } from './exifExtractor';
import { writeExifRecord } from './dynamoWriter';

const s3Client = new S3Client({ region: process.env['AWS_REGION'] ?? 'ap-northeast-1' });

async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array));
  }
  return Buffer.concat(chunks);
}

async function fetchFromS3(bucket: string, key: string): Promise<Buffer> {
  const response = await s3Client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  if (!response.Body) {
    throw new Error(`S3 object body is empty: s3://${bucket}/${key}`);
  }
  return streamToBuffer(response.Body as Readable);
}

export const handler = async (event: S3Event): Promise<void> => {
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    console.log(`Processing s3://${bucket}/${key}`);

    try {
      const imageBuffer = await fetchFromS3(bucket, key);
      const exifData = extractExif(imageBuffer);
      await writeExifRecord(key, record.eventTime, exifData);
      console.log(`Recorded EXIF for ${key}`, {
        make: exifData.make,
        model: exifData.model,
        dateTimeOriginal: exifData.dateTimeOriginal,
      });
    } catch (err) {
      console.error(`Failed to process ${key}:`, err);
      throw err;
    }
  }
};
