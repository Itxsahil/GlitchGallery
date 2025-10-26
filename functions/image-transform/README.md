# Image Transform Function

Appwrite Function for image transformation with intelligent caching.

## Features

- ✅ **URL Normalization**: Handles various URL formats to extract fileId
- ✅ **Smart Caching**: Checks for transformed images before processing
- ✅ **On-Demand Transformation**: Transforms images only when needed
- ✅ **Multiple Formats**: Supports WebP, JPEG, PNG
- ✅ **Configurable Quality**: Adjustable quality settings
- ✅ **Automatic Caching**: Stores transformed images for future requests
- ✅ **Single Bucket**: Uses same bucket for originals and transformed (no extra bucket needed!)

## How It Works

1. **Normalize URL**: Extracts fileId from various URL formats
2. **Check Cache**: Looks for transformed image in same bucket (with `transformed_` prefix)
3. **Cache Hit**: Returns cached image URL immediately
4. **Cache Miss**: 
   - Fetches original image from bucket
   - Applies transformation using Sharp
   - Uploads to same bucket with `transformed_` prefix
   - Returns transformed image URL

## Setup

### 1. No Extra Bucket Needed! ✅

This function stores transformed images in the **same bucket** as originals, using a naming convention:
- **Original**: `fileId.jpg`
- **Transformed**: `transformed_fileId_400x400_q85.webp`

This solves the bucket limit issue on free plans!

### 2. Deploy Function

```bash
# Install Appwrite CLI
npm install -g appwrite

# Login
appwrite login

# Deploy function
appwrite functions create \
  --functionId image-transform \
  --name "Image Transform" \
  --runtime node-18.0 \
  --execute any \
  --path functions/image-transform

# Set environment variables
appwrite functions updateVariables \
  --functionId image-transform \
  --variables APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1 \
  --variables APPWRITE_PROJECT_ID=your-project-id \
  --variables APPWRITE_API_KEY=your-api-key \
  --variables BUCKET_ORIGINAL=images
```

### 3. Deploy Code

```bash
cd functions/image-transform
appwrite functions createDeployment \
  --functionId image-transform \
  --activate true \
  --code .
```

## Usage

### Request Format

```javascript
POST https://cloud.appwrite.io/v1/functions/image-transform/executions

Body:
{
  "fileId": "FILE_ID",           // Or use fileUrl
  "fileUrl": "https://...",      // Alternative to fileId
  "width": 400,                  // Default: 400
  "height": 400,                 // Default: 400
  "quality": 85,                 // Default: 85
  "format": "webp"               // Default: "webp", options: webp, jpeg, png
}
```

### Response Format

```javascript
{
  "success": true,
  "cached": false,               // true if served from cache
  "fileId": "FILE_ID_400x400_q85.webp",
  "originalFileId": "FILE_ID",
  "url": "https://cloud.appwrite.io/v1/storage/buckets/images-transformed/files/...",
  "transformParams": {
    "width": 400,
    "height": 400,
    "quality": 85,
    "format": "webp"
  },
  "size": 45678                  // Size in bytes
}
```

### Example Usage in Frontend

```javascript
// Helper function to get transformed image
async function getTransformedImage(fileId, options = {}) {
  const response = await fetch(
    'https://cloud.appwrite.io/v1/functions/image-transform/executions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Appwrite-Project': 'your-project-id',
      },
      body: JSON.stringify({
        fileId,
        width: options.width || 400,
        height: options.height || 400,
        quality: options.quality || 85,
        format: options.format || 'webp',
      }),
    }
  );

  const result = await response.json();
  return result.url;
}

// Usage
const thumbnailUrl = await getTransformedImage('FILE_ID', {
  width: 300,
  height: 300,
  quality: 80,
  format: 'webp',
});
```

## URL Normalization

The function handles these URL formats:

1. **Full URL**: `https://cloud.appwrite.io/v1/storage/buckets/images/files/FILE_ID/view`
2. **Relative URL**: `/storage/buckets/images/files/FILE_ID/view`
3. **File ID**: `FILE_ID`

## Cache Key Format

Cache keys are generated with a prefix: `transformed_{fileId}_{width}x{height}_q{quality}.{format}`

Example: `transformed_abc123_400x400_q85.webp`

This prefix ensures transformed images are easily identifiable and don't conflict with original files.

## Benefits

1. **Cost Savings**: Transformations are cached, reducing processing
2. **Performance**: Cached images served instantly
3. **Flexibility**: On-demand transformation with custom parameters
4. **Storage Efficiency**: Only stores transformations that are actually used

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APPWRITE_ENDPOINT` | Appwrite API endpoint | `https://cloud.appwrite.io/v1` |
| `APPWRITE_PROJECT_ID` | Your project ID | Required |
| `APPWRITE_API_KEY` | API key with storage permissions | Required |
| `BUCKET_ORIGINAL` | Images bucket ID (for both originals and transformed) | `images` |

## Dependencies

- `node-appwrite`: Appwrite SDK for Node.js
- `sharp`: High-performance image processing

## Error Handling

The function returns appropriate error responses:

- `400`: Missing fileId/fileUrl or invalid URL
- `404`: Original file not found
- `500`: Transformation or upload error

## Performance

- **Cache Hit**: ~50-100ms (just URL generation)
- **Cache Miss**: ~500-2000ms (download + transform + upload)
- **Subsequent Requests**: Instant (served from cache)

## Monitoring

Check function logs in Appwrite Console:
- Functions → image-transform → Executions
- View logs for each execution
- Monitor cache hit/miss ratio