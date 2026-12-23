/**
 * Client-Side Image Compression Utility
 * Compresses images to WebP format using HTML5 Canvas before uploading to Hostinger or Supabase.
 * Keeps payloads well under mobile upload limits and server timeouts.
 */
export const compressImage = (file, maxWidth = 1600, quality = 0.88) => {
  return new Promise((resolve, reject) => {
    // If not an image (e.g. video), return as-is
    if (!file || !file.type || !file.type.startsWith("image/")) {
      resolve(file);
      return;
    }

    // If file is already small (under 150 KB), no need to compress
    if (file.size <= 150 * 1024) {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Failed to decode image data."));
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          // Scale down if image width exceeds maxWidth
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(file); // Fallback to raw file if canvas context unavailable
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              const outputName = file.name.replace(/\.[^/.]+$/, ".webp");
              const compressedFile = new File([blob], outputName, {
                type: "image/webp",
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            },
            "image/webp",
            quality
          );
        } catch (canvasErr) {
          console.warn("[compressImage] Canvas compression fallback:", canvasErr);
          resolve(file);
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
};

