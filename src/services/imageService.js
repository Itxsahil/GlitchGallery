import { databases, ID, Query, Permission, Role } from "../lib/appwrite";
import { DATABASE_ID, COLLECTION_IMAGES, IMAGES_PER_PAGE } from "../lib/constants";
import { storageService } from "./storageService";

export const imageService = {
  /**
   * Create a new image document
   */
  async createImage(userId, file, metadata) {
    try {
      // 1. Upload file to storage
      const uploadedFile = await storageService.uploadFile(file, metadata.onProgress);

      // 2. Get file URLs
      const fileUrl = storageService.getFileUrl(uploadedFile.$id);
      const thumbnailUrl = storageService.getFilePreview(uploadedFile.$id);

      // 3. Get image dimensions
      const dimensions = await this.getImageDimensions(file);

      // 4. Create database document
      const imageDoc = await databases.createDocument(
        DATABASE_ID,
        COLLECTION_IMAGES,
        ID.unique(),
        {
          userId,
          fileId: uploadedFile.$id,
          title: metadata.title || file.name,
          description: metadata.description || "",
          fileUrl: fileUrl.toString(),
          thumbnailUrl: thumbnailUrl.toString(),
          fileSize: file.size,
          mimeType: file.type,
          width: dimensions.width,
          height: dimensions.height,
          tags: metadata.tags || [],
          upvotes: 0,
          downvotes: 0,
          views: 0,
          isPublic: metadata.isPublic !== undefined ? metadata.isPublic : false,
          collectionIds: metadata.collectionIds || [],
        },
        [
          Permission.read(Role.user(userId)),
          Permission.update(Role.user(userId)),
          Permission.delete(Role.user(userId)),
          ...(metadata.isPublic ? [Permission.read(Role.any())] : []),
        ]
      );

      return imageDoc;
    } catch (error) {
      console.error("Create image error:", error);
      throw error;
    }
  },

  /**
   * Get image dimensions from file
   */
  getImageDimensions(file) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({ width: img.width, height: img.height });
      };
      
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ width: 0, height: 0 });
      };
      
      img.src = url;
    });
  },

  /**
   * Get image by ID
   */
  async getImage(imageId) {
    try {
      return await databases.getDocument(DATABASE_ID, COLLECTION_IMAGES, imageId);
    } catch (error) {
      console.error("Get image error:", error);
      throw error;
    }
  },

  /**
   * Update image
   */
  async updateImage(imageId, updates) {
    try {
      return await databases.updateDocument(
        DATABASE_ID,
        COLLECTION_IMAGES,
        imageId,
        updates
      );
    } catch (error) {
      console.error("Update image error:", error);
      throw error;
    }
  },

  /**
   * Delete image
   */
  async deleteImage(imageId) {
    try {
      // 1. Get image document to get fileId
      const image = await this.getImage(imageId);
      
      // 2. Delete file from storage
      await storageService.deleteFile(image.fileId);
      
      // 3. Delete document from database
      await databases.deleteDocument(DATABASE_ID, COLLECTION_IMAGES, imageId);
      
      return true;
    } catch (error) {
      console.error("Delete image error:", error);
      throw error;
    }
  },

  /**
   * Get user's images
   */
  async getUserImages(userId, page = 1) {
    try {
      const offset = (page - 1) * IMAGES_PER_PAGE;
      
      return await databases.listDocuments(DATABASE_ID, COLLECTION_IMAGES, [
        Query.equal("userId", userId),
        Query.orderDesc("$createdAt"),
        Query.limit(IMAGES_PER_PAGE),
        Query.offset(offset),
      ]);
    } catch (error) {
      console.error("Get user images error:", error);
      throw error;
    }
  },

  /**
   * Get public images (explore/feed)
   */
  async getPublicImages(page = 1, sortBy = "recent") {
    try {
      const offset = (page - 1) * IMAGES_PER_PAGE;
      
      const queries = [
        Query.equal("isPublic", true),
        Query.limit(IMAGES_PER_PAGE),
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

      return await databases.listDocuments(DATABASE_ID, COLLECTION_IMAGES, queries);
    } catch (error) {
      console.error("Get public images error:", error);
      throw error;
    }
  },

  /**
   * Get images in a collection
   */
  async getCollectionImages(collectionId, page = 1) {
    try {
      const offset = (page - 1) * IMAGES_PER_PAGE;
      
      return await databases.listDocuments(DATABASE_ID, COLLECTION_IMAGES, [
        Query.search("collectionIds", collectionId),
        Query.orderDesc("$createdAt"),
        Query.limit(IMAGES_PER_PAGE),
        Query.offset(offset),
      ]);
    } catch (error) {
      console.error("Get collection images error:", error);
      throw error;
    }
  },

  /**
   * Add image to collection
   */
  async addToCollection(imageId, collectionId) {
    try {
      const image = await this.getImage(imageId);
      const collectionIds = image.collectionIds || [];
      
      if (!collectionIds.includes(collectionId)) {
        collectionIds.push(collectionId);
        await this.updateImage(imageId, { collectionIds });
      }
      
      return true;
    } catch (error) {
      console.error("Add to collection error:", error);
      throw error;
    }
  },

  /**
   * Remove image from collection
   */
  async removeFromCollection(imageId, collectionId) {
    try {
      const image = await this.getImage(imageId);
      const collectionIds = (image.collectionIds || []).filter(id => id !== collectionId);
      
      await this.updateImage(imageId, { collectionIds });
      return true;
    } catch (error) {
      console.error("Remove from collection error:", error);
      throw error;
    }
  },

  /**
   * Increment view count
   */
  async incrementViews(imageId) {
    try {
      const image = await this.getImage(imageId);
      await this.updateImage(imageId, { views: (image.views || 0) + 1 });
    } catch (error) {
      console.error("Increment views error:", error);
    }
  },

  /**
   * Search images
   */
  async searchImages(query, page = 1) {
    try {
      const offset = (page - 1) * IMAGES_PER_PAGE;
      
      return await databases.listDocuments(DATABASE_ID, COLLECTION_IMAGES, [
        Query.or([
          Query.search("title", query),
          Query.search("description", query),
          Query.search("tags", query),
        ]),
        Query.equal("isPublic", true),
        Query.orderDesc("$createdAt"),
        Query.limit(IMAGES_PER_PAGE),
        Query.offset(offset),
      ]);
    } catch (error) {
      console.error("Search images error:", error);
      throw error;
    }
  },
};