import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.B2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.B2_KEY_ID!,
    secretAccessKey: process.env.B2_APPLICATION_KEY!,
  },
  requestChecksumCalculation: "WHEN_REQUIRED",
});

export async function POST(req: NextRequest) {
  const { originalFilename, passcode } = await req.json();

  if (passcode !== process.env.TRANSFER_PASSCODE) {
    return NextResponse.json({ error: "Invalid passcode" }, { status: 401 });
  }

  if (!originalFilename) {
    return NextResponse.json({ error: "Original filename required" }, { status: 400 });
  }

  const command = new PutObjectCommand({
    Bucket: process.env.B2_BUCKET_NAME!,
    Key: "transfer-file",
    Metadata: {
      "original-name": originalFilename,
    },
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });

  return NextResponse.json({ uploadUrl });
}