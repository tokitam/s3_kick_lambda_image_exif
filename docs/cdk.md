# CDK 設計

## 概要

AWS CDK (TypeScript) でインフラ全体を IaC 管理する。

## ディレクトリ構成

```
s3_kick_lambda_image_exif/
├── cdk/
│   ├── bin/
│   │   └── app.ts              # CDK アプリエントリーポイント
│   ├── lib/
│   │   └── image-exif-stack.ts # スタック定義
│   ├── package.json
│   ├── tsconfig.json
│   └── cdk.json
├── lambda/
│   ├── src/
│   │   ├── index.ts
│   │   ├── exifExtractor.ts
│   │   └── dynamoWriter.ts
│   ├── package.json
│   └── tsconfig.json
├── docs/
├── PROMPT.md
└── TODO.md
```

## スタック構成 (image-exif-stack.ts)

```typescript
import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';

export class ImageExifStack extends cdk.Stack {
  constructor(scope: cdk.App, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // S3 バケット
    const bucket = new s3.Bucket(this, 'ImageBucket', {
      bucketName: 'tokita-20260315-image',
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // DynamoDB テーブル
    const table = new dynamodb.Table(this, 'ImageExifRecords', {
      tableName: 'ImageExifRecords',
      partitionKey: { name: 'imageKey', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'uploadedAt', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Lambda 関数
    const fn = new NodejsFunction(this, 'ExifExtractor', {
      functionName: 'image-exif-extractor',
      entry: '../lambda/src/index.ts',
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        DYNAMODB_TABLE: table.tableName,
      },
    });

    // 権限付与
    bucket.grantRead(fn);
    table.grantWriteData(fn);

    // S3 イベント通知
    bucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(fn),
      { suffix: '.jpg' },
    );
    bucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(fn),
      { suffix: '.jpeg' },
    );
    bucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(fn),
      { suffix: '.tiff' },
    );
    bucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(fn),
      { suffix: '.tif' },
    );
  }
}
```

## デプロイコマンド

```bash
# 初回のみ
cd cdk
npm install
npx cdk bootstrap

# デプロイ
npx cdk deploy

# 差分確認
npx cdk diff

# 削除
npx cdk destroy
```
