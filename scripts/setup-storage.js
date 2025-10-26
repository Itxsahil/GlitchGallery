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

async function setupStorage() {
  console.log("🚀 Starting storage setup...\n");

  try {
    // Check if bucket exists
    try {
      await storage.getBucket(BUCKET_ID);
      console.log(`✓ Bucket '${BUCKET_ID}' already exists`);
    } catch (error) {
      if (error.code === 404) {
        // Create bucket
        await storage.createBucket(
          BUCKET_ID,
          "Images",
          [
            Permission.read(Role.any()), // Anyone can read
            Permission.create(Role.users()), // Authenticated users can upload
            Permission.update(Role.users()),
            Permission.delete(Role.users()),
          ],
          false, // fileSecurity (use bucket-level permissions)
          true, // enabled
          10 * 1024 * 1024, // maxFileSize: 10MB
          ["jpg", "jpeg", "png", "gif", "webp"], // allowedFileExtensions (file extensions, not MIME types)
          "none", // compression
          true, // encryption
          true // antivirus
        );
        console.log(`✓ Created bucket '${BUCKET_ID}'`);
      } else {
        throw error;
      }
    }

    console.log("\n✅ Storage setup completed successfully!");
    console.log("\n📝 Add this to your .env file:");
    console.log(`VITE_BUCKET_IMAGES=${BUCKET_ID}`);
  } catch (error) {
    console.error("❌ Error during setup:", error.message);
    process.exit(1);
  }
}

setupStorage();