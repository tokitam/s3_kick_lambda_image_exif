# アーキテクチャ設計

## 概要

S3 にアップロードされた画像の EXIF 情報を Lambda で抽出し、DynamoDB に記録するシステム。

## 構成図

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
     | EXIF 抽出 (exif-js)
     v
[DynamoDB: ImageExifRecords]
```

## AWSリソース一覧

| リソース種別 | 名前 | 備考 |
|---|---|---|
| S3 バケット | tokita-20260315-image | 画像保存先 |
| Lambda 関数 | image-exif-extractor | EXIF 抽出・記録 |
| DynamoDB テーブル | ImageExifRecords | EXIF データ保存先 |
| IAM ロール | image-exif-lambda-role | Lambda 実行ロール |

## 処理フロー

1. クライアントが S3 バケット `tokita-20260315-image` に画像をアップロード
2. S3 の ObjectCreated イベントが Lambda `image-exif-extractor` をトリガー
3. Lambda が S3 から画像オブジェクトを取得
4. exif-js で EXIF データを解析
5. 解析結果を DynamoDB `ImageExifRecords` テーブルに書き込み

## 対応画像形式

- JPEG / JPG（EXIF 情報を含む主要形式）
- TIFF（EXIF 対応）
- PNG・GIF 等は EXIF なしとして空レコードを記録

## インフラ管理

AWS CDK (TypeScript) を使用して IaC 管理する。
