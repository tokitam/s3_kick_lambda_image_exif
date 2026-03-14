import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

// プロジェクトルート (cdk/ の一つ上)
const PROJECT_ROOT = path.join(__dirname, '../..');

export class ImageExifStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ── S3 バケット ──────────────────────────────────────────────
    const bucket = new s3.Bucket(this, 'ImageBucket', {
      bucketName: 'tokita-20260315-image',
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // ── DynamoDB テーブル ─────────────────────────────────────────
    const table = new dynamodb.Table(this, 'ImageExifRecords', {
      tableName: 'ImageExifRecords',
      partitionKey: { name: 'imageKey', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'uploadedAt', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // ── Lambda ロググループ ────────────────────────────────────────
    const logGroup = new logs.LogGroup(this, 'ExifExtractorLogGroup', {
      logGroupName: '/aws/lambda/image-exif-extractor',
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // ── Lambda 関数 ───────────────────────────────────────────────
    // デプロイ前に lambda/ で `npm run build` を実行して dist/index.js を生成しておくこと
    const fn = new lambda.Function(this, 'ExifExtractor', {
      functionName: 'image-exif-extractor',
      // esbuild でバンドル済みの dist/index.js を参照
      code: lambda.Code.fromAsset(path.join(PROJECT_ROOT, 'lambda/dist')),
      handler: 'index.handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        DYNAMODB_TABLE: table.tableName,
      },
      logGroup,
    });

    // ── 権限付与 ──────────────────────────────────────────────────
    bucket.grantRead(fn);
    table.grantWriteData(fn);

    // ── S3 イベント通知 ───────────────────────────────────────────
    const dest = new s3n.LambdaDestination(fn);
    for (const suffix of ['.jpg', '.jpeg', '.tiff', '.tif']) {
      bucket.addEventNotification(s3.EventType.OBJECT_CREATED, dest, { suffix });
    }

    // ── CloudFormation Outputs ────────────────────────────────────
    new cdk.CfnOutput(this, 'BucketName', {
      value: bucket.bucketName,
      description: '画像アップロード先 S3 バケット名',
    });
    new cdk.CfnOutput(this, 'TableName', {
      value: table.tableName,
      description: 'EXIF 記録先 DynamoDB テーブル名',
    });
    new cdk.CfnOutput(this, 'FunctionName', {
      value: fn.functionName,
      description: 'EXIF 抽出 Lambda 関数名',
    });
  }
}
