/* eslint-disable no-undef */
import { Client, Storage, Permission, Role } from "node-appwrite";
import * as dotenv from "dotenv";

dotenv.config();

const client = new Client()
  .setEndpoint(process.env.VITE_APPWRITE_ENDPOINT)
  .setProject(process.env.VITE_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY);

const storage = new Storage(client);
const BUCKET_ID = "images-transformed";

async function setupTransformedBucket() {
  console.log("🚀 Setting up transformed images bucket...\n");

  try {
    // Check if bucket already exists
    try {
      await storage.getBucket(BUCKET_ID);
      console.log(`✓ Bucket '${BUCKET_ID}' already exists\n`);
      return;
    } catch (error) {
      if (error.code !== 404) throw error;
    }

    // Create bucket for transformed images
    await storage.createBucket(
      BUCKET_ID,
      "Transformed Images",
      [
        Permission.read(Role.any()), // Anyone can read
        Permission.create(Role.users()), // Functions can create
        Permission.update(Role.users()),
        Permission.delete(Role.users()),
      ],
      false, // fileSecurity
      true, // enabled
      50 * 1024 * 1024, // maxFileSize: 50MB (larger for transformed images)
      ["jpg", "jpeg", "png", "gif", "webp"], // allowedFileExtensions
      "none", // compression
      true, // encryption
      false // antivirus (not needed for transformed images)
    );

    console.log(`✓ Created bucket '${BUCKET_ID}'`);
    console.log("\n✅ Transformed bucket setup completed successfully!");
    console.log("\n📝 This bucket will store:");
    console.log("   - Resized images");
    console.log("   - Format-converted images");
    console.log("   - Optimized thumbnails");
    console.log("\n💡 Images are cached here for faster delivery");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

setupTransformedBucket();