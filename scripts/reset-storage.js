/* eslint-disable no-undef */
import { Client, Storage, Permission, Role } from "node-appwrite";
import * as dotenv from "dotenv";

dotenv.config();

const client = new Client()
  .setEndpoint(process.env.VITE_APPWRITE_ENDPOINT)
  .setProject(process.env.VITE_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY);

const storage = new Storage(client);
const BUCKET_ID = process.env.VITE_BUCKET_IMAGES || "images";

async function resetStorage() {
  console.log("🚀 Resetting storage bucket...\n");

  try {
    // Delete existing bucket
    try {
      await storage.deleteBucket(BUCKET_ID);
      console.log(`✓ Deleted existing bucket '${BUCKET_ID}'`);
    } catch (error) {
      if (error.code === 404) {
        console.log(`✓ Bucket '${BUCKET_ID}' doesn't exist, creating new one...`);
      } else {
        throw error;
      }
    }

    // Wait a moment for deletion to complete
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Create new bucket with correct settings
    await storage.createBucket(
      BUCKET_ID,
      "Images",
      [
        Permission.read(Role.any()),
        Permission.create(Role.users()),
        Permission.update(Role.users()),
        Permission.delete(Role.users()),
      ],
      false,
      true,
      10 * 1024 * 1024, // 10MB
      ["jpg", "jpeg", "png", "gif", "webp"], // File extensions, NOT MIME types
      "none",
      true,
      true
    );
    console.log(`✓ Created new bucket '${BUCKET_ID}' with correct settings`);

    console.log("\n✅ Storage reset completed successfully!");
    console.log("\n📝 Bucket is now configured to accept:");
    console.log("   - jpg, jpeg, png, gif, webp files");
    console.log("   - Max file size: 10MB");
  } catch (error) {
    console.error("❌ Error during reset:", error.message);
    process.exit(1);
  }
}

resetStorage();