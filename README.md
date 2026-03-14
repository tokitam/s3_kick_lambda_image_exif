# s3_kick_lambda_image_exif

S3 に画像をアップロードすると Lambda が起動し、EXIF データを抽出して DynamoDB に記録するシステム。

## アーキテクチャ

```
[クライアント]
     |
     | 画像アップロード (PUT)
     v
[S3: tokita-20260315-image]
     |
     | ObjectCreated イベント
     v
[Lambda: image-exif-extractor]
     |
     | EXIF 抽出 (exifreader)
     v
[DynamoDB: ImageExifRecords]
```

## AWSリソース

| リソース | 名前 |
|---|---|
| S3 バケット | tokita-20260315-image |
| Lambda 関数 | image-exif-extractor |
| DynamoDB テーブル | ImageExifRecords |

## ディレクトリ構成

```
.
├── cdk/                  # AWS CDK インフラ定義 (TypeScript)
│   ├── bin/app.ts
│   └── lib/image-exif-stack.ts
├── lambda/               # Lambda 関数ソース (TypeScript)
│   └── src/
│       ├── index.ts          # ハンドラー
│       ├── exifExtractor.ts  # EXIF 解析 (exifreader)
│       └── dynamoWriter.ts   # DynamoDB 書き込み
├── docs/                 # 詳細設計ドキュメント
├── PROMPT.md
└── TODO.md
```

## セットアップ

### 必要なもの

- Node.js 22.x
- AWS CLI (認証情報設定済み)
- AWS CDK v2

### インストール

```bash
# Lambda 依存パッケージ
cd lambda
npm install

# CDK 依存パッケージ
cd ../cdk
npm install
```

## 開発

### テスト実行

```bash
cd lambda
npm test
```

### Lambda ビルド

```bash
cd lambda
npm run build   # dist/index.js を生成
```

### 型チェック

```bash
cd lambda
npm run type-check
```

## デプロイ

```bash
# Lambda をビルド (必須)
cd lambda && npm run build

# CDK デプロイ
cd ../cdk
npx cdk bootstrap   # 初回のみ
npx cdk deploy
```

## 動作確認

```bash
# 画像をアップロード
aws s3 cp <画像>.jpg s3://tokita-20260315-image/

# DynamoDB でレコード確認
aws dynamodb scan --table-name ImageExifRecords --region ap-northeast-1

# Lambda ログ確認
aws logs tail /aws/lambda/image-exif-extractor --follow --region ap-northeast-1
```

## 対応画像形式

S3 イベント通知は以下の拡張子のみ Lambda をトリガーします。

- `.jpg` / `.jpeg`
- `.tiff` / `.tif`

## DynamoDB スキーマ

| 属性 | キー | 説明 |
|---|---|---|
| imageKey | PK | S3 オブジェクトキー |
| uploadedAt | SK | アップロード日時 (ISO 8601) |
| make | — | カメラメーカー |
| model | — | カメラモデル |
| dateTimeOriginal | — | 撮影日時 |
| exposureTime | — | 露出時間 |
| fNumber | — | F 値 |
| isoSpeedRatings | — | ISO 感度 |
| focalLength | — | 焦点距離 (mm) |
| gpsLatitude | — | 緯度 (10進数) |
| gpsLongitude | — | 経度 (10進数) |
| rawExif | — | 全 EXIF タグ (生データ) |

EXIF が存在しないフィールドは省略されます（スパース属性）。
