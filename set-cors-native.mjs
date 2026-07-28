const keyId = "0057630d77832920000000001";
const applicationKey = "K005tT3mox3PJvxg3yhhEewvlVKaW0I";

async function run() {
    // Step 1: authorize
    const authRes = await fetch("https://api.backblazeb2.com/b2api/v3/b2_authorize_account", {
        headers: {
            Authorization: "Basic " + Buffer.from(`${keyId}:${applicationKey}`).toString("base64"),
        },
    });
    const auth = await authRes.json();
    if (!authRes.ok) throw new Error(JSON.stringify(auth));

    const { apiInfo, authorizationToken } = auth;
    const apiUrl = apiInfo.storageApi.apiUrl;
    const accountId = auth.accountId;
    const bucketName = "abhay202606"; // your bucket name

    // Step 2: find the bucket ID
    const listRes = await fetch(`${apiUrl}/b2api/v3/b2_list_buckets`, {
        method: "POST",
        headers: {
            Authorization: authorizationToken,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ accountId, bucketName }),
    });
    const listData = await listRes.json();
    if (!listRes.ok) throw new Error(JSON.stringify(listData));

    const bucket = listData.buckets[0];
    console.log("Found bucket:", bucket.bucketId, bucket.bucketType);

    // Step 3: update CORS rules
    const updateRes = await fetch(`${apiUrl}/b2api/v3/b2_update_bucket`, {
        method: "POST",
        headers: {
            Authorization: authorizationToken,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            accountId,
            bucketId: bucket.bucketId,
            corsRules: [
                {
                    corsRuleName: "allowLocalAndAll",
                    allowedOrigins: [
                        "http://localhost:3000",
                        "https://file-transfer-blue.vercel.app",
                    ],
                    allowedOperations: [
                        "s3_put",
                        "s3_get",
                        "s3_head",
                        "b2_upload_file",
                        "b2_download_file_by_name",
                        "b2_download_file_by_id",
                    ],
                    allowedHeaders: ["*"],
                    exposeHeaders: ["ETag"],
                    maxAgeSeconds: 3600,
                },
            ],
        }),
    });
    const updateData = await updateRes.json();
    if (!updateRes.ok) throw new Error(JSON.stringify(updateData));

    console.log("CORS rules updated:", JSON.stringify(updateData.corsRules, null, 2));
}

run().catch(console.error);