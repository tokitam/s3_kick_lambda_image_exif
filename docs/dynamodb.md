# DynamoDB 設計

## テーブル概要

| 項目 | 値 |
|---|---|
| テーブル名 | ImageExifRecords |
| リージョン | ap-northeast-1 (東京) |
| 課金モード | オンデマンド |

## キー設計

| 属性名 | 型 | キー種別 | 説明 |
|---|---|---|---|
| imageKey | String | パーティションキー (PK) | S3 オブジェクトキー |
| uploadedAt | String | ソートキー (SK) | ISO 8601 形式のイベント発生時刻 |

> パーティションキーに S3 オブジェクトキーを使うことで、同一画像の再アップロード（上書き）を別レコードとして履歴管理できる。

## 属性一覧

| 属性名 | 型 | 説明 | EXIF タグ |
|---|---|---|---|
| imageKey | String | S3 オブジェクトキー | — |
| uploadedAt | String | アップロード日時 (ISO 8601) | — |
| make | String | カメラメーカー | Make (0x010F) |
| model | String | カメラモデル | Model (0x0110) |
| software | String | 編集ソフト | Software (0x0131) |
| dateTime | String | 撮影日時 | DateTime (0x0132) |
| dateTimeOriginal | String | オリジナル撮影日時 | DateTimeOriginal (0x9003) |
| exposureTime | String | 露出時間 | ExposureTime (0x829A) |
| fNumber | Number | F 値 | FNumber (0x829D) |
| isoSpeedRatings | Number | ISO 感度 | ISOSpeedRatings (0x8827) |
| focalLength | Number | 焦点距離 (mm) | FocalLength (0x920A) |
| gpsLatitude | Number | 緯度 (10進数) | GPSLatitude (0x0002) |
| gpsLongitude | Number | 経度 (10進数) | GPSLongitude (0x0004) |
| gpsAltitude | Number | 高度 (m) | GPSAltitude (0x0006) |
| imageWidth | Number | 画像幅 (px) | ImageWidth (0xA002) |
| imageHeight | Number | 画像高さ (px) | ImageLength (0xA003) |
| orientation | Number | 回転向き | Orientation (0x0112) |
| rawExif | Map | 全 EXIF データ (生) | — |

> EXIF 情報が存在しない場合、対応属性は省略（DynamoDB のスパース属性）。
> `rawExif` に解析できた全タグを Map 型で保存する。

## レコード例

```json
{
  "imageKey": "2026/03/15/550e8400-e29b-41d4-a716-446655440000.jpg",
  "uploadedAt": "2026-03-15T10:00:00.000Z",
  "make": "Canon",
  "model": "Canon EOS R5",
  "dateTimeOriginal": "2026:03:14 15:23:01",
  "exposureTime": "1/250",
  "fNumber": 5.6,
  "isoSpeedRatings": 400,
  "focalLength": 85,
  "gpsLatitude": 35.6895,
  "gpsLongitude": 139.6917,
  "imageWidth": 8192,
  "imageHeight": 5464,
  "orientation": 1,
  "rawExif": { ... }
}
```
