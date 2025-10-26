import { databases, ID, Query, Permission, Role } from "../lib/appwrite";
import { DATABASE_ID, COLLECTION_COLLECTIONS, COLLECTIONS_PER_PAGE } from "../lib/constants";

export const collectionService = {
  /**
   * Create a new collection
   */
  async createCollection(userId, data) {
    try {
      const collectionDoc = await databases.createDocument(
        DATABASE_ID,
        COLLECTION_COLLECTIONS,
        ID.unique(),
        {
          userId,
          name: data.name,
          description: data.description || "",
          coverImageId: data.coverImageId || "",
          coverImageUrl: data.coverImageUrl || "",
          isPublic: data.isPublic !== undefined ? data.isPublic : false,
          imageCount: 0,
          upvotes: 0,
          downvotes: 0,
          views: 0,
          tags: data.tags || [],
        },
        [
          Permission.read(Role.user(userId)),
          Permission.update(Role.user(userId)),
          Permission.delete(Role.user(userId)),
          ...(data.isPublic ? [Permission.read(Role.any())] : []),
        ]
      );

      return collectionDoc;
    } catch (error) {
      console.error("Create collection error:", error);
      throw error;
    }
  },

  /**
   * Get collection by ID
   */
  async getCollection(collectionId) {
    try {
      return await databases.getDocument(DATABASE_ID, COLLECTION_COLLECTIONS, collectionId);
    } catch (error) {
      console.error("Get collection error:", error);
      throw error;
    }
  },

  /**
   * Update collection
   */
  async updateCollection(collectionId, updates) {
    try {
      return await databases.updateDocument(
        DATABASE_ID,
        COLLECTION_COLLECTIONS,
        collectionId,
        updates
      );
    } catch (error) {
      console.error("Update collection error:", error);
      throw error;
    }
  },

  /**
   * Delete collection
   */
  async deleteCollection(collectionId) {
    try {
      await databases.deleteDocument(DATABASE_ID, COLLECTION_COLLECTIONS, collectionId);
      return true;
    } catch (error) {
      console.error("Delete collection error:", error);
      throw error;
    }
  },

  /**
   * Get user's collections
   */
  async getUserCollections(userId, page = 1) {
    try {
      const offset = (page - 1) * COLLECTIONS_PER_PAGE;
      
      return await databases.listDocuments(DATABASE_ID, COLLECTION_COLLECTIONS, [
        Query.equal("userId", userId),
        Query.orderDesc("$createdAt"),
        Query.limit(COLLECTIONS_PER_PAGE),
        Query.offset(offset),
      ]);
    } catch (error) {
      console.error("Get user collections error:", error);
      throw error;
    }
  },

  /**
   * Get public collections
   */
  async getPublicCollections(page = 1, sortBy = "recent") {
    try {
      const offset = (page - 1) * COLLECTIONS_PER_PAGE;
      
      const queries = [
        Query.equal("isPublic", true),
        Query.limit(COLLECTIONS_PER_PAGE),
        Query.offset(offset),
      ];

      // Add sorting
      if (sortBy === "popular") {
        queries.push(Query.orderDesc("upvotes"));
      } else if (sortBy === "trending") {
        queries.push(Query.orderDesc("views"));
      } else {
        queries.push(Query.orderDesc("$createdAt"));
      }

      return await databases.listDocuments(DATABASE_ID, COLLECTION_COLLECTIONS, queries);
    } catch (error) {
      console.error("Get public collections error:", error);
      throw error;
    }
  },

  /**
   * Increment image count
   */
  async incrementImageCount(collectionId) {
    try {
      const collection = await this.getCollection(collectionId);
      await this.updateCollection(collectionId, {
        imageCount: (collection.imageCount || 0) + 1,
      });
    } catch (error) {
      console.error("Increment image count error:", error);
    }
  },

  /**
   * Decrement image count
   */
  async decrementImageCount(collectionId) {
    try {
      const collection = await this.getCollection(collectionId);
      const newCount = Math.max(0, (collection.imageCount || 0) - 1);
      await this.updateCollection(collectionId, { imageCount: newCount });
    } catch (error) {
      console.error("Decrement image count error:", error);
    }
  },

  /**
   * Increment view count
   */
  async incrementViews(collectionId) {
    try {
      const collection = await this.getCollection(collectionId);
      await this.updateCollection(collectionId, {
        views: (collection.views || 0) + 1,
      });
    } catch (error) {
      console.error("Increment views error:", error);
    }
  },

  /**
   * Search collections
   */
  async searchCollections(query, page = 1) {
    try {
      const offset = (page - 1) * COLLECTIONS_PER_PAGE;
      
      return await databases.listDocuments(DATABASE_ID, COLLECTION_COLLECTIONS, [
        Query.or([
          Query.search("name", query),
          Query.search("description", query),
          Query.search("tags", query),
        ]),
        Query.equal("isPublic", true),
        Query.orderDesc("$createdAt"),
        Query.limit(COLLECTIONS_PER_PAGE),
        Query.offset(offset),
      ]);
    } catch (error) {
      console.error("Search collections error:", error);
      throw error;
    }
  },
};