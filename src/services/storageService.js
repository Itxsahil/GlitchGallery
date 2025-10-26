import { storage, ID } from "../lib/appwrite";
import { BUCKET_IMAGES, MAX_FILE_SIZE, ALLOWED_FILE_TYPES } from "../lib/constants";

export const storageService = {
  /**
   * Validate file before upload
   */
  validateFile(file) {
    if (!file) {
      throw new Error("No file provided");
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`File size must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB`);
    }

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      throw new Error("Invalid file type. Only images are allowed (JPEG, PNG, GIF, WebP)");
    }

    return true;
  },

  /**
   * Upload file to storage
   */
  async uploadFile(file, onProgress) {
    try {
      this.validateFile(file);

      const fileId = ID.unique();
      
      const response = await storage.createFile(
        BUCKET_IMAGES,
        fileId,
        file,
        undefined, // permissions (use bucket-level)
        onProgress
      );

      return response;
    } catch (error) {
      console.error("Upload error:", error);
      throw error;
    }
  },

  /**
   * Get file URL
   */
  getFileUrl(fileId) {
    try {
      return storage.getFileView(BUCKET_IMAGES, fileId);
    } catch (error) {
      console.error("Get file URL error:", error);
      throw error;
    }
  },

  /**
   * Get file preview (thumbnail)
   */
  getFilePreview(fileId, width = 400, height = 400) {
    try {
      return storage.getFilePreview(
        BUCKET_IMAGES,
        fileId,
        width,
        height,
        "center",
        85 // quality
      );
    } catch (error) {
      console.error("Get file preview error:", error);
      throw error;
    }
  },

  /**
   * Delete file from storage
   */
  async deleteFile(fileId) {
    try {
      await storage.deleteFile(BUCKET_IMAGES, fileId);
      return true;
    } catch (error) {
      console.error("Delete file error:", error);
      throw error;
    }
  },

  /**
   * Get file metadata
   */
  async getFile(fileId) {
    try {
      return await storage.getFile(BUCKET_IMAGES, fileId);
    } catch (error) {
      console.error("Get file error:", error);
      throw error;
    }
  },
};