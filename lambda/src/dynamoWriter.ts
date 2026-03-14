import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { ExifData } from './exifExtractor';

const client = new DynamoDBClient({ region: process.env['AWS_REGION'] ?? 'ap-northeast-1' });
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env['DYNAMODB_TABLE'] ?? 'ImageExifRecords';

/**
 * DynamoDB の属性値に使えない型 (undefined, Infinity, NaN) を除去する。
 * rawExif には任意の値が入り得るため、JSON ラウンドトリップで安全な値のみ残す。
 */
function sanitizeRawExif(raw: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(
    JSON.stringify(raw, (_key, val) => {
      if (typeof val === 'number' && !isFinite(val)) return undefined;
      return val;
    }),
  ) as Record<string, unknown>;
}

export async function writeExifRecord(
  imageKey: string,
  uploadedAt: string,
  exif: ExifData,
): Promise<void> {
  const item: Record<string, unknown> = {
    imageKey,
    uploadedAt,
    rawExif: sanitizeRawExif(exif.rawExif),
  };

  // 存在する属性のみセット (DynamoDB のスパース属性)
  if (exif.make !== undefined) item['make'] = exif.make;
  if (exif.model !== undefined) item['model'] = exif.model;
  if (exif.software !== undefined) item['software'] = exif.software;
  if (exif.dateTime !== undefined) item['dateTime'] = exif.dateTime;
  if (exif.dateTimeOriginal !== undefined) item['dateTimeOriginal'] = exif.dateTimeOriginal;
  if (exif.exposureTime !== undefined) item['exposureTime'] = exif.exposureTime;
  if (exif.fNumber !== undefined) item['fNumber'] = exif.fNumber;
  if (exif.isoSpeedRatings !== undefined) item['isoSpeedRatings'] = exif.isoSpeedRatings;
  if (exif.focalLength !== undefined) item['focalLength'] = exif.focalLength;
  if (exif.gpsLatitude !== undefined) item['gpsLatitude'] = exif.gpsLatitude;
  if (exif.gpsLongitude !== undefined) item['gpsLongitude'] = exif.gpsLongitude;
  if (exif.gpsAltitude !== undefined) item['gpsAltitude'] = exif.gpsAltitude;
  if (exif.imageWidth !== undefined) item['imageWidth'] = exif.imageWidth;
  if (exif.imageHeight !== undefined) item['imageHeight'] = exif.imageHeight;
  if (exif.orientation !== undefined) item['orientation'] = exif.orientation;

  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item,
    }),
  );
}
