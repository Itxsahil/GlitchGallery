// Database and Collection IDs
export const DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID;
export const COLLECTION_USERS = import.meta.env.VITE_COLLECTION_USERS;
export const COLLECTION_IMAGES = import.meta.env.VITE_COLLECTION_IMAGES;
export const COLLECTION_COLLECTIONS = import.meta.env.VITE_COLLECTION_COLLECTIONS;
export const COLLECTION_VOTES = import.meta.env.VITE_COLLECTION_VOTES;

// Storage Bucket ID
export const BUCKET_IMAGES = import.meta.env.VITE_BUCKET_IMAGES || "images";

// File upload limits
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_FILE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
];

// Pagination
export const IMAGES_PER_PAGE = 20;
export const COLLECTIONS_PER_PAGE = 12;