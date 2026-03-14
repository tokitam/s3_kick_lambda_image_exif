import { extractExif } from '../exifExtractor';

// exifreader の default export をモック
jest.mock('exifreader', () => ({
  __esModule: true,
  default: { load: jest.fn() },
}));

import ExifReader from 'exifreader';

/** exifreader のタグオブジェクト形式を生成するヘルパー */
function tag(description: string): { description: string } {
  return { description };
}

/** テスト内で型なしモックとして使うショートカット */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockLoad = (): jest.Mock => ExifReader.load as any;

describe('extractExif', () => {
  const dummyBuffer = Buffer.from([0xff, 0xd8]);

  afterEach(() => {
    mockLoad().mockReset();
  });

  test('EXIF がない画像で例外が発生した場合、空の rawExif を返す', () => {
    mockLoad().mockImplementation(() => {
      throw new Error('No Exif data');
    });

    const result = extractExif(dummyBuffer);

    expect(result.rawExif).toEqual({});
    expect(result.make).toBeUndefined();
  });

  test('基本的な EXIF フィールドを正しくマッピングする', () => {
    mockLoad().mockReturnValue({
      Make: tag('Canon'),
      Model: tag('Canon EOS R5'),
      Software: tag('Adobe Lightroom'),
      DateTime: tag('2026:03:15 10:00:00'),
      DateTimeOriginal: tag('2026:03:14 15:23:01'),
      Orientation: tag('1'),
      ISOSpeedRatings: tag('400'),
    });

    const result = extractExif(dummyBuffer);

    expect(result.make).toBe('Canon');
    expect(result.model).toBe('Canon EOS R5');
    expect(result.software).toBe('Adobe Lightroom');
    expect(result.dateTime).toBe('2026:03:15 10:00:00');
    expect(result.dateTimeOriginal).toBe('2026:03:14 15:23:01');
    expect(result.orientation).toBe(1);
    expect(result.isoSpeedRatings).toBe(400);
  });

  test('FNumber を小数第1位に丸める', () => {
    mockLoad().mockReturnValue({ FNumber: tag('5.6') });

    const result = extractExif(dummyBuffer);

    expect(result.fNumber).toBe(5.6);
  });

  test('FocalLength を小数第1位に丸める', () => {
    mockLoad().mockReturnValue({ FocalLength: tag('85.0 mm') });

    const result = extractExif(dummyBuffer);

    // "85.0 mm" → parseFloat → 85
    expect(result.focalLength).toBe(85);
  });

  test('ExposureTime を description 文字列のまま保持する', () => {
    mockLoad().mockReturnValue({ ExposureTime: tag('1/250') });

    const result = extractExif(dummyBuffer);

    expect(result.exposureTime).toBe('1/250');
  });

  test('GPS 座標 (北緯・東経) を数値に変換する', () => {
    mockLoad().mockReturnValue({
      GPSLatitude: tag('35.6895'),
      GPSLatitudeRef: tag('N'),
      GPSLongitude: tag('139.6917'),
      GPSLongitudeRef: tag('E'),
    });

    const result = extractExif(dummyBuffer);

    expect(result.gpsLatitude).toBeCloseTo(35.6895, 4);
    expect(result.gpsLongitude).toBeCloseTo(139.6917, 4);
  });

  test('南緯・西経は負の値になる', () => {
    mockLoad().mockReturnValue({
      GPSLatitude: tag('33.8688'),
      GPSLatitudeRef: tag('S'),
      GPSLongitude: tag('151.2093'),
      GPSLongitudeRef: tag('W'),
    });

    const result = extractExif(dummyBuffer);

    expect(result.gpsLatitude).toBeLessThan(0);
    expect(result.gpsLongitude).toBeLessThan(0);
  });

  test('Make の前後空白をトリムする', () => {
    mockLoad().mockReturnValue({ Make: tag('  Nikon  ') });

    const result = extractExif(dummyBuffer);

    expect(result.make).toBe('Nikon');
  });

  test('rawExif に各タグの description が含まれる', () => {
    mockLoad().mockReturnValue({
      Make: tag('Sony'),
      Model: tag('A7R V'),
      ISOSpeedRatings: tag('1600'),
    });

    const result = extractExif(dummyBuffer);

    expect(result.rawExif['Make']).toBe('Sony');
    expect(result.rawExif['Model']).toBe('A7R V');
    expect(result.rawExif['ISOSpeedRatings']).toBe('1600');
  });
});
