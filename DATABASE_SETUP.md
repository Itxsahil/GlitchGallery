# Database Setup Guide

## Overview

This project includes an automated database setup script that creates all necessary Appwrite collections at build time. The script checks if collections exist and only creates missing ones.

## What Gets Created

### Database: `glitch-gallery`

### Collections:

1. **users** - Extended user profiles
2. **images** - Uploaded images with metadata
3. **collections** - User-created collections/albums
4. **votes** - Upvote/downvote tracking

## Prerequisites

### 1. Get Your Appwrite API Key

You need an API key with database permissions:

1. Go to [Appwrite Console](https://cloud.appwrite.io/console)
2. Select your project
3. Navigate to **Settings** → **API Keys**
4. Click **"Create API Key"**
5. Name it: `Database Setup Key`
6. Set scopes:
   - ✅ `databases.read`
   - ✅ `databases.write`
   - ✅ `collections.read`
   - ✅ `collections.write`
   - ✅ `attributes.read`
   - ✅ `attributes.write`
   - ✅ `indexes.read`
   - ✅ `indexes.write`
7. Copy the generated API key

### 2. Update Your .env File

Add the API key to your `.env` file:

```env
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=your-project-id
VITE_APPWRITE_PROJECT_NAME=Glitch Gallery

# Required for database setup
APPWRITE_API_KEY=your-api-key-here

# These will be used by the setup script
VITE_APPWRITE_DATABASE_ID=glitch-gallery
VITE_COLLECTION_USERS=users
VITE_COLLECTION_IMAGES=images
VITE_COLLECTION_COLLECTIONS=collections
VITE_COLLECTION_VOTES=votes
```

## Running the Setup

### Option 1: Manual Setup (Recommended First Time)

```bash
npm run setup:db
```

This will:
- ✅ Create the database if it doesn't exist
- ✅ Create all 4 collections
- ✅ Set up attributes for each collection
- ✅ Create indexes for efficient queries
- ✅ Configure permissions

### Option 2: Automatic on Build

The setup script runs automatically before every build:

```bash
npm run build
```

The `prebuild` hook ensures the database is set up before building.

## Database Schema

### 1. Users Collection

```javascript
{
  userId: string (unique),      // Appwrite Auth user ID
  username: string (unique),    // Unique username
  displayName: string,          // Display name
  bio: string,                  // User bio
  avatarUrl: string,            // Profile picture URL
  totalImages: number,          // Count of images
  totalCollections: number      // Count of collections
}
```

**Indexes:**
- `userId_index` (unique)
- `username_index` (unique)

**Permissions:**
- Read: Anyone
- Create/Update/Delete: Authenticated users

---

### 2. Images Collection

```javascript
{
  userId: string,               // Owner's user ID
  fileId: string,               // Appwrite Storage file ID
  title: string,                // Image title
  description: string,          // Image description
  fileUrl: string,              // Direct URL to image
  thumbnailUrl: string,         // Thumbnail URL
  fileSize: number,             // Size in bytes
  mimeType: string,             // image/jpeg, image/png, etc.
  width: number,                // Image width
  height: number,               // Image height
  tags: string[],               // Array of tags
  upvotes: number,              // Total upvotes
  downvotes: number,            // Total downvotes
  views: number,                // View count
  isPublic: boolean,            // Public or private
  collectionIds: string[]       // Collections this image belongs to
}
```

**Indexes:**
- `userId_index` (for user's images)
- `isPublic_index` (for public gallery)
- `upvotes_index` (DESC - for trending)

**Permissions:**
- Document-level security (set per document)
- Owner can read/write/update/delete
- Public can read if `isPublic: true`

---

### 3. Collections Collection

```javascript
{
  userId: string,               // Owner's user ID
  name: string,                 // Collection name
  description: string,          // Collection description
  coverImageId: string,         // Cover image ID
  coverImageUrl: string,        // Cover image URL
  isPublic: boolean,            // Public or private
  imageCount: number,           // Number of images
  upvotes: number,              // Total upvotes
  downvotes: number,            // Total downvotes
  views: number,                // View count
  tags: string[]                // Collection tags
}
```

**Indexes:**
- `userId_index` (for user's collections)
- `isPublic_index` (for public collections)
- `upvotes_index` (DESC - for trending)

**Permissions:**
- Document-level security
- Owner can read/write/update/delete
- Public can read if `isPublic: true`

---

### 4. Votes Collection

```javascript
{
  userId: string,               // User who voted
  targetType: enum,             // "image" or "collection"
  targetId: string,             // ID of image or collection
  voteType: enum                // "upvote" or "downvote"
}
```

**Indexes:**
- `userId_index` (user's votes)
- `targetId_index` (votes on specific item)
- `user_target_index` (unique - one vote per user per item)

**Permissions:**
- Read: Anyone (to show vote counts)
- Create: Authenticated users
- Update/Delete: Document owner

---

## Verification

After running the setup, verify in Appwrite Console:

1. Go to **Databases**
2. You should see `glitch-gallery` database
3. Inside, you should see 4 collections:
   - users
   - images
   - collections
   - votes
4. Click each collection to see attributes and indexes

## Troubleshooting

### Error: "Invalid API key"
- Make sure you copied the API key correctly
- Verify the API key has all required scopes
- Check that the key hasn't expired

### Error: "Project not found"
- Verify `VITE_APPWRITE_PROJECT_ID` is correct
- Make sure you're using the right Appwrite endpoint

### Error: "Collection already exists"
- This is normal! The script checks and skips existing collections
- It will only create missing collections

### Error: "Attribute already exists"
- The script doesn't handle attribute updates
- If you need to modify attributes, delete the collection in Appwrite Console and re-run

## Re-running the Setup

The script is **idempotent** - you can run it multiple times safely:

```bash
npm run setup:db
```

It will:
- ✅ Skip existing database
- ✅ Skip existing collections
- ✅ Only create what's missing

## Next Steps

After setup is complete:

1. ✅ Database and collections are ready
2. ✅ Start building features:
   - Image upload
   - Collection management
   - Voting system
3. ✅ Use the collection IDs from `.env` in your code

## Example Usage in Code

```javascript
import { databases } from './lib/appwrite';

// Create a new image document
const image = await databases.createDocument(
  process.env.VITE_APPWRITE_DATABASE_ID,
  process.env.VITE_COLLECTION_IMAGES,
  ID.unique(),
  {
    userId: user.$id,
    title: "My Image",
    fileUrl: "https://...",
    isPublic: true,
    upvotes: 0,
    downvotes: 0
  },
  [
    Permission.read(Role.user(user.$id)),
    Permission.write(Role.user(user.$id)),
    Permission.read(Role.any()) // Public can read
  ]
);
```

## Security Notes

⚠️ **IMPORTANT:**
- Never commit your `.env` file
- Never expose your `APPWRITE_API_KEY` in client-side code
- The API key is only for the setup script (server-side)
- Client-side code uses the regular Appwrite SDK without API keys

---

**Setup complete!** 🎉 Your database is ready for Glitch Gallery!