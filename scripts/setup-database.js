/* eslint-disable no-undef */
import { Client, Databases, Permission, Role } from "node-appwrite";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

const client = new Client()
  .setEndpoint(process.env.VITE_APPWRITE_ENDPOINT)
  .setProject(process.env.VITE_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY); // You'll need to add this to .env

const databases = new Databases(client);
const DATABASE_ID = process.env.VITE_APPWRITE_DATABASE_ID || "glitch-gallery";

// Collection IDs
const COLLECTIONS = {
  USERS: "users",
  IMAGES: "images",
  COLLECTIONS: "collections",
  VOTES: "votes",
};

async function setupDatabase() {
  console.log("🚀 Starting database setup...\n");

  try {
    // Step 1: Create database if it doesn't exist
    await createDatabase();

    // Step 2: Create collections
    await createUsersCollection();
    await createImagesCollection();
    await createCollectionsCollection();
    await createVotesCollection();

    console.log("\n✅ Database setup completed successfully!");
    console.log("\n📝 Add these to your .env file:");
    console.log(`VITE_APPWRITE_DATABASE_ID=${DATABASE_ID}`);
    console.log(`VITE_COLLECTION_USERS=${COLLECTIONS.USERS}`);
    console.log(`VITE_COLLECTION_IMAGES=${COLLECTIONS.IMAGES}`);
    console.log(`VITE_COLLECTION_COLLECTIONS=${COLLECTIONS.COLLECTIONS}`);
    console.log(`VITE_COLLECTION_VOTES=${COLLECTIONS.VOTES}`);
  } catch (error) {
    console.error("❌ Error during setup:", error.message);
    process.exit(1);
  }
}

async function createDatabase() {
  try {
    await databases.get(DATABASE_ID);
    console.log(`✓ Database '${DATABASE_ID}' already exists`);
  } catch (error) {
    if (error.code === 404) {
      await databases.create(DATABASE_ID, "Glitch Gallery");
      console.log(`✓ Created database '${DATABASE_ID}'`);
    } else {
      throw error;
    }
  }
}

async function createUsersCollection() {
  console.log("\n📦 Setting up 'users' collection...");

  try {
    await databases.getCollection(DATABASE_ID, COLLECTIONS.USERS);
    console.log("  ✓ Collection already exists");
    return;
  } catch (error) {
    if (error.code !== 404) throw error;
  }

  await databases.createCollection(
    DATABASE_ID,
    COLLECTIONS.USERS,
    "Users",
    [Permission.read(Role.any()), Permission.create(Role.users())],
    false,
    true
  );

  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.USERS, "userId", 255, true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.USERS, "username", 50, true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.USERS, "displayName", 100, false);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.USERS, "bio", 500, false);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.USERS, "avatarUrl", 2000, false);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.USERS, "totalImages", false, 0, 0);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.USERS, "totalCollections", false, 0, 0);

  await databases.createIndex(DATABASE_ID, COLLECTIONS.USERS, "userId_index", "unique", ["userId"]);
  await databases.createIndex(DATABASE_ID, COLLECTIONS.USERS, "username_index", "unique", ["username"]);

  console.log("  ✓ Created 'users' collection");
}

async function createImagesCollection() {
  console.log("\n📦 Setting up 'images' collection...");

  try {
    await databases.getCollection(DATABASE_ID, COLLECTIONS.IMAGES);
    console.log("  ✓ Collection already exists");
    return;
  } catch (error) {
    if (error.code !== 404) throw error;
  }

  await databases.createCollection(
    DATABASE_ID,
    COLLECTIONS.IMAGES,
    "Images",
    [
      Permission.create(Role.users()), // Authenticated users can create documents
      Permission.read(Role.users()),   // Authenticated users can read
    ],
    true, // documentSecurity - allows per-document permissions
    true  // enabled
  );

  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "userId", 255, true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "fileId", 255, true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "title", 200, true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "description", 2000, false);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "fileUrl", 2000, true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "thumbnailUrl", 2000, false);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "fileSize", false);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "mimeType", 100, false);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "width", false);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "height", false);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "tags", 1000, false, undefined, true);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "upvotes", false, 0, 0);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "downvotes", false, 0, 0);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "views", false, 0, 0);
  await databases.createBooleanAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "isPublic", false, false);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.IMAGES, "collectionIds", 50, false, undefined, true);

  await databases.createIndex(DATABASE_ID, COLLECTIONS.IMAGES, "userId_index", "key", ["userId"]);
  await databases.createIndex(DATABASE_ID, COLLECTIONS.IMAGES, "isPublic_index", "key", ["isPublic"]);
  await databases.createIndex(DATABASE_ID, COLLECTIONS.IMAGES, "upvotes_index", "key", ["upvotes"], ["DESC"]);

  console.log("  ✓ Created 'images' collection");
}

async function createCollectionsCollection() {
  console.log("\n📦 Setting up 'collections' collection...");

  try {
    await databases.getCollection(DATABASE_ID, COLLECTIONS.COLLECTIONS);
    console.log("  ✓ Collection already exists");
    return;
  } catch (error) {
    if (error.code !== 404) throw error;
  }

  await databases.createCollection(
    DATABASE_ID,
    COLLECTIONS.COLLECTIONS,
    "Collections",
    [
      Permission.create(Role.users()), // Authenticated users can create documents
      Permission.read(Role.users()),   // Authenticated users can read
    ],
    true, // documentSecurity - allows per-document permissions
    true  // enabled
  );

  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "userId", 255, true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "name", 200, true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "description", 2000, false);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "coverImageId", 255, false);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "coverImageUrl", 2000, false);
  await databases.createBooleanAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "isPublic", false, false);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "imageCount", false, 0, 0);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "upvotes", false, 0, 0);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "downvotes", false, 0, 0);
  await databases.createIntegerAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "views", false, 0, 0);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.COLLECTIONS, "tags", 1000, false, undefined, true);

  await databases.createIndex(DATABASE_ID, COLLECTIONS.COLLECTIONS, "userId_index", "key", ["userId"]);
  await databases.createIndex(DATABASE_ID, COLLECTIONS.COLLECTIONS, "isPublic_index", "key", ["isPublic"]);
  await databases.createIndex(DATABASE_ID, COLLECTIONS.COLLECTIONS, "upvotes_index", "key", ["upvotes"], ["DESC"]);

  console.log("  ✓ Created 'collections' collection");
}

async function createVotesCollection() {
  console.log("\n📦 Setting up 'votes' collection...");

  try {
    await databases.getCollection(DATABASE_ID, COLLECTIONS.VOTES);
    console.log("  ✓ Collection already exists");
    return;
  } catch (error) {
    if (error.code !== 404) throw error;
  }

  await databases.createCollection(
    DATABASE_ID,
    COLLECTIONS.VOTES,
    "Votes",
    [Permission.read(Role.any()), Permission.create(Role.users())],
    true,
    true
  );

  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.VOTES, "userId", 255, true);
  await databases.createEnumAttribute(DATABASE_ID, COLLECTIONS.VOTES, "targetType", ["image", "collection"], true);
  await databases.createStringAttribute(DATABASE_ID, COLLECTIONS.VOTES, "targetId", 255, true);
  await databases.createEnumAttribute(DATABASE_ID, COLLECTIONS.VOTES, "voteType", ["upvote", "downvote"], true);

  await databases.createIndex(DATABASE_ID, COLLECTIONS.VOTES, "userId_index", "key", ["userId"]);
  await databases.createIndex(DATABASE_ID, COLLECTIONS.VOTES, "targetId_index", "key", ["targetId"]);
  await databases.createIndex(DATABASE_ID, COLLECTIONS.VOTES, "user_target_index", "unique", ["userId", "targetId"]);

  console.log("  ✓ Created 'votes' collection");
}

setupDatabase();