import { writeExifRecord } from '../dynamoWriter';
import { ExifData } from '../exifExtractor';

// AWS SDK をモック
jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn().mockImplementation(() => ({})),
}));

// jest.mock はホイストされるため、factory 内で直接 jest.fn() を生成する
const mockSend = jest.fn();
jest.mock('@aws-sdk/lib-dynamodb', () => {
  const send = jest.fn();
  // テスト内から mockSend として参照できるよう同じ関数を差し込む
  return {
    DynamoDBDocumentClient: {
      from: jest.fn().mockReturnValue({ send }),
    },
    PutCommand: jest.fn().mockImplementation((input: unknown) => ({ input })),
    __mockSend: send,
  };
});

import * as libDynamodb from '@aws-sdk/lib-dynamodb';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const actualMockSend: jest.Mock = (libDynamodb as any).__mockSend as jest.Mock;
import { PutCommand } from '@aws-sdk/lib-dynamodb';

describe('writeExifRecord', () => {
  afterEach(() => {
    actualMockSend.mockReset();
    (PutCommand as jest.MockedClass<typeof PutCommand>).mockClear();
  });

  test('DynamoDB PutCommand が正しいパラメータで呼ばれる', async () => {
    actualMockSend.mockResolvedValueOnce({});

    const exif: ExifData = {
      make: 'Canon',
      model: 'EOS R5',
      isoSpeedRatings: 400,
      rawExif: { Make: 'Canon', Model: 'EOS R5' },
    };

    await writeExifRecord('2026/03/15/test.jpg', '2026-03-15T10:00:00.000Z', exif);

    expect(actualMockSend).toHaveBeenCalledTimes(1);
    const putCommandArg = (PutCommand as jest.MockedClass<typeof PutCommand>).mock.calls[0][0];
    const item = putCommandArg.Item!;
    expect(item['imageKey']).toBe('2026/03/15/test.jpg');
    expect(item['uploadedAt']).toBe('2026-03-15T10:00:00.000Z');
    expect(item['make']).toBe('Canon');
    expect(item['model']).toBe('EOS R5');
    expect(item['isoSpeedRatings']).toBe(400);
  });

  test('undefined の属性は Item に含まれない', async () => {
    actualMockSend.mockResolvedValueOnce({});

    const exif: ExifData = {
      rawExif: {},
    };

    await writeExifRecord('no-exif.jpg', '2026-03-15T10:00:00.000Z', exif);

    const putCommandArg = (PutCommand as jest.MockedClass<typeof PutCommand>).mock.calls[0][0];
    const item = putCommandArg.Item!;
    expect(item).not.toHaveProperty('make');
    expect(item).not.toHaveProperty('model');
    expect(item).toHaveProperty('imageKey');
    expect(item).toHaveProperty('rawExif');
  });

  test('rawExif に Infinity が含まれる場合、除去される', async () => {
    actualMockSend.mockResolvedValueOnce({});

    const exif: ExifData = {
      rawExif: { validKey: 'value', badNumber: Infinity },
    };

    await writeExifRecord('test.jpg', '2026-03-15T10:00:00.000Z', exif);

    const putCommandArg = (PutCommand as jest.MockedClass<typeof PutCommand>).mock.calls[0][0];
    const rawExif = putCommandArg.Item!['rawExif'] as Record<string, unknown>;
    expect(rawExif['validKey']).toBe('value');
    expect(rawExif['badNumber']).toBeUndefined();
  });

  test('DynamoDB でエラーが発生した場合、例外をスローする', async () => {
    actualMockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

    const exif: ExifData = { rawExif: {} };

    await expect(writeExifRecord('test.jpg', '2026-03-15T10:00:00.000Z', exif)).rejects.toThrow(
      'DynamoDB error',
    );
  });
});
