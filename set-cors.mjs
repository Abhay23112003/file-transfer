import { S3Client, PutBucketCorsCommand, GetBucketCorsCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: "auto",
  endpoint: "https://s3.us-east-005.backblazeb2.com", // your exact endpoint
  credentials: {
    accessKeyId: "0057630d77832920000000001",
    secretAccessKey: "K005tT3mox3PJvxg3yhhEewvlVKaW0I",
  },
});

const bucket = "abhay202606"; // your bucket name

const corsConfig = {
  Bucket: bucket,
  CORSConfiguration: {
    CORSRules: [
      {
        AllowedOrigins: ["http://localhost:3000", "*"],
        AllowedMethods: ["GET", "PUT", "HEAD"],
        AllowedHeaders: ["*"],
        ExposeHeaders: ["ETag"],
        MaxAgeSeconds: 3600,
      },
    ],
  },
};

async function run() {
  await s3.send(new PutBucketCorsCommand(corsConfig));
  console.log("CORS rule applied.");

  const result = await s3.send(new GetBucketCorsCommand({ Bucket: bucket }));
  console.log("Current CORS rules:", JSON.stringify(result.CORSRules, null, 2));
}

run().catch(console.error);