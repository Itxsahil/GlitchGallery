# 🚀 Image Transform Function Deployment Guide

## Overview

This Appwrite Function provides intelligent image transformation with caching, solving the limitation of image transformations not being available in your current plan.

### **How It Works:**

1. **URL Normalization** → Extracts fileId from any URL format
2. **Cache Check** → Looks in `images-transformed` bucket
3. **Cache Hit** → Returns cached image instantly ⚡
4. **Cache Miss** → Transforms image, caches it, returns URL

### **Benefits:**

- ✅ **No Plan Upgrade Needed** - Works with any Appwrite plan
- ✅ **Smart Caching** - Transforms once, serves forever
- ✅ **Cost Effective** - Only processes when needed
- ✅ **Fast** - Cached responses in ~50ms
- ✅ **Flexible** - Custom sizes, quality, formats

---

## 📋 Prerequisites

1. Appwrite project with API key
2. Node.js 18+ installed
3. Appwrite CLI installed

---

## 🛠️ Setup Steps

### Step 1: Create Transformed Bucket

Run the setup script:

```bash
node scripts/setup-transformed-bucket.js
```

This creates the `images-transformed` bucket where cached transformations are stored.

**Output:**
```
🚀 Setting up transformed images bucket...
✓ Created bucket 'images-transformed'
✅ Transformed bucket setup completed successfully!
```

---

### Step 2: Install Appwrite CLI

```bash
npm install -g appwrite
```

Verify installation:
```bash
appwrite --version
```

---

### Step 3: Login to Appwrite

```bash
appwrite login
```

Follow the prompts to authenticate with your Appwrite account.

---

### Step 4: Initialize Project (if not done)

```bash
appwrite init project
```

Select your project from the list.

---

### Step 5: Create the Function

```bash
appwrite functions create \
  --functionId image-transform \
  --name "Image Transform" \
  --runtime node-18.0 \
  --execute any \
  --entrypoint "functions/image-transform/index.js"
```

**Response:**
```json
{
  "$id": "image-transform",
  "name": "Image Transform",
  "runtime": "node-18.0",
  "execute": ["any"]
}
```

---

### Step 6: Set Environment Variables

```bash
appwrite functions updateVariables \
  --functionId image-transform \
  --variables '{
    "APPWRITE_ENDPOINT": "https://cloud.appwrite.io/v1",
    "APPWRITE_PROJECT_ID": "YOUR_PROJECT_ID",
    "APPWRITE_API_KEY": "YOUR_API_KEY",
    "BUCKET_ORIGINAL": "images",
    "BUCKET_TRANSFORMED": "images-transformed"
  }'
```

**Replace:**
- `YOUR_PROJECT_ID` with your actual project ID
- `YOUR_API_KEY` with your API key (needs storage permissions)

---

### Step 7: Deploy the Function

```bash
cd functions/image-transform
npm install
cd ../..

appwrite functions createDeployment \
  --functionId image-transform \
  --activate true \
  --code functions/image-transform
```

**This will:**
1. Package the function code
2. Upload to Appwrite
3. Install dependencies (node-appwrite, sharp)
4. Activate the deployment

**Wait for deployment to complete** (check in Appwrite Console → Functions)

---

## 🧪 Testing the Function

### Test 1: Direct API Call

```bash
curl -X POST \
  https://cloud.appwrite.io/v1/functions/image-transform/executions \
  -H "Content-Type: application/json" \
  -H "X-Appwrite-Project: YOUR_PROJECT_ID" \
  -d '{
    "fileId": "YOUR_FILE_ID",
    "width": 300,
    "height": 300,
    "quality": 80,
    "format": "webp"
  }'
```

### Test 2: From Frontend

Create a helper service in your app:

```javascript
// src/services/transformService.js
export const transformService = {
  async getTransformedImage(fileId, options = {}) {
    const response = await fetch(
      `${import.meta.env.VITE_APPWRITE_ENDPOINT}/functions/image-transform/executions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Appwrite-Project': import.meta.env.VITE_APPWRITE_PROJECT_ID,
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
    
    if (!result.success) {
      throw new Error(result.error);
    }

    return result.url;
  },
};
```

### Test 3: Use in Gallery

Update `Gallery.jsx` to use transformed images:

```javascript
import { transformService } from "../services/transformService";

// In your component
const [transformedUrls, setTransformedUrls] = useState({});

useEffect(() => {
  // Transform images after loading
  images.forEach(async (image) => {
    try {
      const url = await transformService.getTransformedImage(image.fileId, {
        width: 400,
        height: 400,
        quality: 85,
        format: 'webp',
      });
      setTransformedUrls(prev => ({ ...prev, [image.$id]: url }));
    } catch (error) {
      console.error('Transform error:', error);
    }
  });
}, [images]);

// In your render
<img 
  src={transformedUrls[image.$id] || image.thumbnailUrl} 
  alt={image.title}
/>
```

---

## 📊 Monitoring

### View Function Logs

1. Go to Appwrite Console
2. Navigate to **Functions** → **image-transform**
3. Click **Executions** tab
4. View logs for each execution

### Check Cache Performance

Look for these log messages:
- `Found cached image` → Cache hit ✅
- `Cache miss for` → Cache miss, will transform
- `Successfully transformed and cached` → New cache entry created

### Monitor Metrics

- **Execution Time**: Should be ~50-100ms for cache hits
- **Cache Hit Ratio**: Aim for >80% after initial requests
- **Error Rate**: Should be <1%

---

## 🎯 Usage Examples

### Example 1: Thumbnail Generation

```javascript
const thumbnail = await transformService.getTransformedImage(fileId, {
  width: 200,
  height: 200,
  quality: 70,
  format: 'webp',
});
```

### Example 2: Responsive Images

```javascript
// Small (mobile)
const small = await transformService.getTransformedImage(fileId, {
  width: 400,
  height: 400,
});

// Medium (tablet)
const medium = await transformService.getTransformedImage(fileId, {
  width: 800,
  height: 800,
});

// Large (desktop)
const large = await transformService.getTransformedImage(fileId, {
  width: 1200,
  height: 1200,
});
```

### Example 3: Format Conversion

```javascript
// Convert to WebP for modern browsers
const webp = await transformService.getTransformedImage(fileId, {
  format: 'webp',
  quality: 85,
});

// Fallback to JPEG
const jpeg = await transformService.getTransformedImage(fileId, {
  format: 'jpeg',
  quality: 85,
});
```

---

## 🔧 Troubleshooting

### Issue: Function not found

**Solution:** Make sure function is deployed and activated
```bash
appwrite functions list
```

### Issue: Permission denied

**Solution:** Check API key has storage permissions
- Go to Appwrite Console → Settings → API Keys
- Ensure key has `storage.read` and `storage.write` permissions

### Issue: Original file not found

**Solution:** Verify fileId is correct
```bash
appwrite storage getFile \
  --bucketId images \
  --fileId YOUR_FILE_ID
```

### Issue: Slow transformations

**Solution:** 
1. Check Sharp is installed correctly
2. Reduce image quality/size
3. Monitor function execution time in console

### Issue: Cache not working

**Solution:**
1. Verify `images-transformed` bucket exists
2. Check bucket permissions allow function to create files
3. Look for errors in function logs

---

## 💡 Best Practices

### 1. Preload Common Sizes

Generate common sizes on upload:

```javascript
async function handleUploadSuccess(image) {
  // Generate common sizes in background
  const sizes = [
    { width: 200, height: 200 }, // Thumbnail
    { width: 400, height: 400 }, // Small
    { width: 800, height: 800 }, // Medium
  ];

  sizes.forEach(async (size) => {
    await transformService.getTransformedImage(image.fileId, size);
  });
}
```

### 2. Use WebP Format

WebP provides better compression:
```javascript
format: 'webp', quality: 85
```

### 3. Lazy Load Transformations

Only transform images when they're visible:
```javascript
<img 
  loading="lazy"
  src={transformedUrl}
/>
```

### 4. Handle Errors Gracefully

```javascript
try {
  const url = await transformService.getTransformedImage(fileId);
  return url;
} catch (error) {
  console.error('Transform failed, using original:', error);
  return originalUrl; // Fallback to original
}
```

---

## 📈 Performance Optimization

### Cache Warming

Pre-generate transformations for popular images:

```javascript
async function warmCache(popularImages) {
  for (const image of popularImages) {
    await transformService.getTransformedImage(image.fileId, {
      width: 400,
      height: 400,
    });
  }
}
```

### Batch Processing

Transform multiple images in parallel:

```javascript
const transformPromises = images.map(img => 
  transformService.getTransformedImage(img.fileId, options)
);

const urls = await Promise.all(transformPromises);
```

---

## 🎉 Success!

Your image transformation function is now deployed and ready to use!

### Next Steps:

1. ✅ Test with a sample image
2. ✅ Integrate into Gallery component
3. ✅ Monitor cache performance
4. ✅ Optimize based on usage patterns

### Resources:

- [Appwrite Functions Docs](https://appwrite.io/docs/functions)
- [Sharp Documentation](https://sharp.pixelplumbing.com/)
- Function README: `functions/image-transform/README.md`

---

**Need Help?** Check function logs in Appwrite Console for detailed error messages.