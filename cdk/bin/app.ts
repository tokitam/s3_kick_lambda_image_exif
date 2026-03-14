#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { ImageExifStack } from '../lib/image-exif-stack';

const app = new cdk.App();

new ImageExifStack(app, 'ImageExifStack', {
  env: {
    region: 'ap-northeast-1',
  },
  description: 'S3 画像アップロードをトリガーに EXIF を抽出して DynamoDB に記録するスタック',
});
