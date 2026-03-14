# PROMPT

## 2026-03-15

名前 s3_kick_lambda_image_exif
アップロードされた画像の exif を調べて記録します。
TypeScript の exif-js を使って。
S3 へ画像アップロード、アップロード終了をきっかけに lambda 関数起動、
lambda 関数の中で exif を調べて、 DynamoDB へ記録します。
S3 のバケットは tokita_20260315_image としてください。
まずは詳細設計を docs/ 以下に作成してください。
プロンプトは PROMPT.md に日時付きで記録してください。
作業項目を記録する TODO.md を作成します。作業し終わった項目からチェックを付けていきます。
実装はまだです。
