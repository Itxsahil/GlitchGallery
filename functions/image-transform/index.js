/* eslint-env node */
/* global process, Buffer */
import { Client, Storage, InputFile } from "node-appwrite";
import "dotenv/config";
import sharp from "sharp";

/**
 * Appwrite Function: Image Transformation with Caching
 *
 * This function:
 * 1. Normalizes image URLs to extract fileId
 * 2. Checks if transformed image exists in cache bucket
 * 3. If not, fetches original, transforms it, and caches it
 * 4. Returns the transformed image URL
 */

export default async ({ req, res, log, error }) => {
  try {
    // Parse request body
    const { fileId, fileUrl, width, height, quality, format } = JSON.parse(
      req.body || "{}"
    );

    if (!fileId && !fileUrl) {
      return res.json(
        {
          success: false,
          error: "fileId or fileUrl is required",
        },
        400
      );
    }

    // Initialize Appwrite client
    const client = new Client()
      .setEndpoint(
        process.env.APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1"
      )
      .setProject(process.env.APPWRITE_PROJECT_ID)
      .setKey(process.env.APPWRITE_API_KEY);

    const storage = new Storage(client);

    // Bucket ID (using same bucket for originals and transformed)
    const BUCKET_ID = process.env.BUCKET_ORIGINAL || "images";

    // Step 1: Normalize URL to get fileId
    const normalizedFileId = fileId || extractFileIdFromUrl(fileUrl);

    if (!normalizedFileId) {
      return res.json(
        {
          success: false,
          error: "Could not extract fileId from URL",
        },
        400
      );
    }

    log(`Processing image: ${normalizedFileId}`);

    // Step 2: Generate cache key based on transformation params
    const transformParams = {
      width: width || 400,
      height: height || 400,
      quality: quality || 85,
      format: format || "webp",
    };

    const cacheKey = generateCacheKey(normalizedFileId, transformParams);
    log(`Cache key: ${cacheKey}`);

    // Step 3: Check if transformed image exists in same bucket
    try {
      await storage.getFile(BUCKET_ID, cacheKey);
      log(`Found cached image: ${cacheKey}`);

      // Return cached image URL
      const cachedUrl = `${process.env.APPWRITE_ENDPOINT}/storage/buckets/${BUCKET_ID}/files/${cacheKey}/view?project=${process.env.APPWRITE_PROJECT_ID}`;

      return res.json({
        success: true,
        cached: true,
        fileId: cacheKey,
        url: cachedUrl,
        transformParams,
      });
    } catch (err) {
      // Cache miss - continue to transformation
      if (err.code !== 404) {
        throw err;
      }
      log(`Cache miss for: ${cacheKey}`);
    }

    // Step 4: Fetch original image from same bucket
    log(`Fetching original image: ${normalizedFileId}`);
    const originalFile = await storage.getFileDownload(
      BUCKET_ID,
      normalizedFileId
    );

    // Step 5: Transform image using Sharp
    log(`Transforming image with params:`, transformParams);
    const transformedBuffer = await transformImage(
      Buffer.from(originalFile),
      transformParams
    );

    // Step 6: Upload transformed image to same bucket
    log(`Uploading transformed image to cache: ${cacheKey}`);
    await storage.createFile(
      BUCKET_ID,
      cacheKey,
      InputFile.fromBuffer(
        transformedBuffer,
        `${cacheKey}.${transformParams.format}`
      )
    );

    // Step 7: Return transformed image URL
    const transformedUrl = `${process.env.APPWRITE_ENDPOINT}/storage/buckets/${BUCKET_ID}/files/${cacheKey}/view?project=${process.env.APPWRITE_PROJECT_ID}`;

    log(`Successfully transformed and cached: ${cacheKey}`);

    return res.json({
      success: true,
      cached: false,
      fileId: cacheKey,
      originalFileId: normalizedFileId,
      url: transformedUrl,
      transformParams,
      size: transformedBuffer.length,
    });
  } catch (err) {
    error(`Error: ${err.message}`);
    return res.json(
      {
        success: false,
        error: err.message,
      },
      500
    );
  }
};

/**
 * Extract fileId from Appwrite URL
 */
function extractFileIdFromUrl(url) {
  if (!url) return null;

  // Handle different URL formats:
  // 1. Full URL: https://cloud.appwrite.io/v1/storage/buckets/images/files/FILE_ID/view
  // 2. Relative URL: /storage/buckets/images/files/FILE_ID/view
  // 3. Just fileId: FILE_ID

  // If it's already just an ID (no slashes), return it
  if (!url.includes("/")) {
    return url;
  }

  // Extract from URL pattern
  const patterns = [
    /\/files\/([^/?]+)/, // Match /files/FILE_ID
    /buckets\/[^/]+\/files\/([^/?]+)/, // Match buckets/BUCKET/files/FILE_ID
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Generate cache key based on fileId and transformation params
 * Adds 'transformed_' prefix to distinguish from originals
 */
function generateCacheKey(fileId, params) {
  const { width, height, quality, format } = params;
  // Create a deterministic key with prefix: transformed_fileId_width_height_quality_format
  return `transformed_${fileId}_${width}x${height}_q${quality}.${format}`;
}

/**
 * Transform image using Sharp
 */
async function transformImage(buffer, params) {
  const { width, height, quality, format } = params;

  let transformer = sharp(buffer).resize(width, height, {
    fit: "cover",
    position: "center",
  });

  // Apply format-specific options
  switch (format) {
    case "webp":
      transformer = transformer.webp({ quality });
      break;
    case "jpeg":
    case "jpg":
      transformer = transformer.jpeg({ quality });
      break;
    case "png":
      transformer = transformer.png({ quality });
      break;
    default:
      transformer = transformer.webp({ quality });
  }

  return await transformer.toBuffer();
}
