# Lambda 設計

## 関数概要

| 項目 | 値 |
|---|---|
| 関数名 | image-exif-extractor |
| ランタイム | Node.js 22.x |
| アーキテクチャ | arm64 (Graviton2) |
| タイムアウト | 30 秒 |
| メモリ | 256 MB |
| 言語 | TypeScript (esbuild でバンドル) |

## 環境変数

| 変数名 | 値 | 説明 |
|---|---|---|
| DYNAMODB_TABLE | ImageExifRecords | DynamoDB テーブル名 |
| AWS_REGION | ap-northeast-1 | リージョン |

## IAM ロール・ポリシー

ロール名: `image-exif-lambda-role`

```json
{
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::tokita-20260315-image/*"
    },
    {
      "Effect": "Allow",
      "Action": ["dynamodb:PutItem"],
      "Resource": "arn:aws:dynamodb:ap-northeast-1:*:table/ImageExifRecords"
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:*:*:*"
    }
  ]
}
```

## 処理フロー

```
1. S3 イベントを受け取る
2. Records 配列をループ
3. 各レコードから bucket name と object key を取得
4. S3 GetObject で画像バイナリを取得
5. Buffer を exif-js で解析
6. 抽出した EXIF データを整形
7. DynamoDB PutItem で記録
8. エラー時はログ出力し、エラーをスロー（S3 イベントのリトライ対象にする）
```

## 依存ライブラリ

| パッケージ | 用途 |
|---|---|
| exif-js | EXIF データ解析（※後述の注記参照） |
| @aws-sdk/client-s3 | S3 からオブジェクト取得 |
| @aws-sdk/client-dynamodb | DynamoDB への書き込み |
| @aws-sdk/lib-dynamodb | DynamoDB DocumentClient |

> **注記 exif-js について**
> exif-js はもともとブラウザ向けライブラリのため、Node.js 環境では `Buffer` を `ArrayBuffer` に変換して渡す必要がある。
> Node.js Lambda 環境での動作確認が必要。代替として `exifreader` や `piexifjs` も候補。
> 実装フェーズで動作検証を行い、問題があれば代替ライブラリへ切り替える。

## ソースコード構成

```
lambda/
├── src/
│   ├── index.ts          # ハンドラーエントリーポイント
│   ├── exifExtractor.ts  # EXIF 解析ロジック
│   └── dynamoWriter.ts   # DynamoDB 書き込みロジック
├── package.json
├── tsconfig.json
└── esbuild.config.js
```

## ハンドラー概要 (index.ts)

```typescript
import { S3Event } from 'aws-lambda';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { extractExif } from './exifExtractor';
import { writeExifRecord } from './dynamoWriter';

export const handler = async (event: S3Event): Promise<void> => {
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    const imageBuffer = await fetchFromS3(bucket, key);
    const exifData = await extractExif(imageBuffer);
    await writeExifRecord(key, record.eventTime, exifData);
  }
};
```
