# TODO

## 設計

- [x] アーキテクチャ設計 (docs/architecture.md)
- [x] S3 設計 (docs/s3.md)
- [x] Lambda 設計 (docs/lambda.md)
- [x] DynamoDB 設計 (docs/dynamodb.md)
- [x] CDK 設計 (docs/cdk.md)

## 実装

### CDK (インフラ)

- [x] cdk/ ディレクトリ初期化
- [x] ImageExifStack 実装 (S3, DynamoDB, Lambda, イベント通知)
- [x] `cdk synth` で CloudFormation テンプレート生成確認

### Lambda

- [x] lambda/ ディレクトリ初期化
- [x] TypeScript / esbuild 設定
- [x] 依存パッケージインストール (exif-js, @aws-sdk/*)
- [x] `exifExtractor.ts` 実装 (exif-js による EXIF 解析)
- [x] Node.js 環境での exif-js 動作確認（Buffer → DataView 変換で対応済み）
- [x] `dynamoWriter.ts` 実装 (DynamoDB PutItem)
- [x] `index.ts` ハンドラー実装
- [x] Lambda ビルドスクリプト作成 (esbuild)

### テスト

- [x] exifExtractor の単体テスト (10 テスト通過)
- [x] dynamoWriter の単体テスト (4 テスト通過)
- [ ] Lambda ハンドラーの結合テスト (SAM Local またはモック S3 イベント)

## デプロイ・動作確認

- [x] AWS 環境へ CDK デプロイ (ap-northeast-1, 2026-03-15)
- [x] テスト画像をアップロードして Lambda 起動確認
- [x] DynamoDB に EXIF レコードが記録されることを確認
- [x] CloudWatch Logs でエラーがないことを確認
