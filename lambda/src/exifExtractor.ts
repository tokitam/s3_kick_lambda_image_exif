// exif-js はブラウザ向けライブラリのため Node.js + esbuild 環境で動作しなかった。
// exifreader は Node.js ネイティブで TypeScript 型定義内蔵のため切り替えた。
import ExifReader from 'exifreader';

export interface ExifData {
  make?: string;
  model?: string;
  software?: string;
  dateTime?: string;
  dateTimeOriginal?: string;
  exposureTime?: string;
  fNumber?: number;
  isoSpeedRatings?: number;
  focalLength?: number;
  gpsLatitude?: number;
  gpsLongitude?: number;
  gpsAltitude?: number;
  imageWidth?: number;
  imageHeight?: number;
  orientation?: number;
  rawExif: Record<string, unknown>;
}

function toFloat(description: string | undefined): number | undefined {
  if (description === undefined) return undefined;
  const n = parseFloat(description);
  return isFinite(n) ? n : undefined;
}

function toInt(description: string | undefined): number | undefined {
  if (description === undefined) return undefined;
  const n = parseInt(description, 10);
  return isFinite(n) ? n : undefined;
}

/**
 * exifreader で Buffer から EXIF を解析する。
 * exifreader は Node.js の Buffer を直接受け取れる。
 */
export function extractExif(buffer: Buffer): ExifData {
  let tags: ExifReader.Tags;
  try {
    tags = ExifReader.load(buffer, { expanded: false });
  } catch {
    // EXIF がない画像 (PNG 等) は空のレコードを返す
    return { rawExif: {} };
  }

  // rawExif: 各タグの description を保存（DynamoDB に安全な値のみ）
  const rawExif: Record<string, unknown> = {};
  for (const [key, tag] of Object.entries(tags)) {
    if (tag && typeof tag === 'object' && 'description' in tag) {
      rawExif[key] = (tag as { description: unknown }).description;
    }
  }

  const result: ExifData = { rawExif };

  const get = (key: string) => {
    const tag = tags[key as keyof ExifReader.Tags];
    if (!tag || typeof tag !== 'object') return undefined;
    return (tag as { description?: string }).description;
  };

  const make = get('Make');
  if (make) result.make = make.trim();

  const model = get('Model');
  if (model) result.model = model.trim();

  const software = get('Software');
  if (software) result.software = software.trim();

  const dateTime = get('DateTime');
  if (dateTime) result.dateTime = dateTime;

  const dateTimeOriginal = get('DateTimeOriginal');
  if (dateTimeOriginal) result.dateTimeOriginal = dateTimeOriginal;

  const exposureTime = get('ExposureTime');
  if (exposureTime) result.exposureTime = exposureTime;

  const fNumber = toFloat(get('FNumber'));
  if (fNumber !== undefined) result.fNumber = Math.round(fNumber * 10) / 10;

  const iso = toInt(get('ISOSpeedRatings'));
  if (iso !== undefined) result.isoSpeedRatings = iso;

  const focalLength = toFloat(get('FocalLength'));
  if (focalLength !== undefined) result.focalLength = Math.round(focalLength * 10) / 10;

  // exifreader の GPSLatitude.description は "35.6895" のような10進数文字列
  const gpsLat = toFloat(get('GPSLatitude'));
  const gpsLatRef = get('GPSLatitudeRef');
  if (gpsLat !== undefined) {
    result.gpsLatitude = gpsLatRef === 'S' ? -gpsLat : gpsLat;
  }

  const gpsLon = toFloat(get('GPSLongitude'));
  const gpsLonRef = get('GPSLongitudeRef');
  if (gpsLon !== undefined) {
    result.gpsLongitude = gpsLonRef === 'W' ? -gpsLon : gpsLon;
  }

  const gpsAlt = toFloat(get('GPSAltitude'));
  if (gpsAlt !== undefined) result.gpsAltitude = Math.round(gpsAlt * 10) / 10;

  const imageWidth = toInt(get('Image Width') ?? get('PixelXDimension'));
  if (imageWidth !== undefined) result.imageWidth = imageWidth;

  const imageHeight = toInt(get('Image Height') ?? get('PixelYDimension'));
  if (imageHeight !== undefined) result.imageHeight = imageHeight;

  const orientation = toInt(get('Orientation'));
  if (orientation !== undefined) result.orientation = orientation;

  return result;
}
