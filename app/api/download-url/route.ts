import { NextRequest, NextResponse } from "next/server";
import { S3Client, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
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
  const { passcode } = await req.json();

  if (passcode !== process.env.TRANSFER_PASSCODE) {
    return NextResponse.json({ error: "Invalid passcode" }, { status: 401 });
  }

  const bucket = process.env.B2_BUCKET_NAME!;
  const key = "transfer-file";

  // Fetch the stored metadata to recover the original filename
  let originalName = "transfer-file";
  try {
    const head = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    originalName = head.Metadata?.["original-name"] || originalName;
  } catch {
    return NextResponse.json({ error: "No file has been uploaded yet" }, { status: 404 });
  }

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${originalName}"`,
  });

  const downloadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });

  return NextResponse.json({ downloadUrl });
}