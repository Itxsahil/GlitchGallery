/* eslint-disable no-undef */
import { Client, Databases, Permission, Role } from "node-appwrite";
import * as dotenv from "dotenv";

dotenv.config();

const client = new Client()
  .setEndpoint(process.env.VITE_APPWRITE_ENDPOINT)
  .setProject(process.env.VITE_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const DATABASE_ID = process.env.VITE_APPWRITE_DATABASE_ID || "glitch-gallery";

const COLLECTIONS = {
  IMAGES: "images",
  COLLECTIONS: "collections",
};

async function fixPermissions() {
  console.log("🚀 Fixing collection permissions...\n");

  try {
    // Update images collection permissions
    await databases.updateCollection(
      DATABASE_ID,
      COLLECTIONS.IMAGES,
      "Images",
      [
        Permission.create(Role.users()), // Authenticated users can create
        Permission.read(Role.users()),   // Authenticated users can read
      ],
      true, // documentSecurity - allows per-document permissions
      true  // enabled
    );
    console.log("✓ Updated 'images' collection permissions");

    // Update collections collection permissions
    await databases.updateCollection(
      DATABASE_ID,
      COLLECTIONS.COLLECTIONS,
      "Collections",
      [
        Permission.create(Role.users()), // Authenticated users can create
        Permission.read(Role.users()),   // Authenticated users can read
      ],
      true, // documentSecurity
      true  // enabled
    );
    console.log("✓ Updated 'collections' collection permissions");

    console.log("\n✅ Permissions fixed successfully!");
    console.log("\n📝 Authenticated users can now:");
    console.log("   - Create images and collections");
    console.log("   - Document-level permissions control read/update/delete");
  } catch (error) {
    console.error("❌ Error fixing permissions:", error.message);
    process.exit(1);
  }
}

fixPermissions();