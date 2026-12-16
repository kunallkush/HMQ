export const DEFAULT_OFFLINE_QR_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <rect width="240" height="240" rx="16" fill="#ffffff"/>
    <rect x="14" y="14" width="212" height="212" rx="12" fill="none" stroke="#2563EB" stroke-width="2" stroke-dasharray="6 4"/>
    <g fill="#0F172A">
      <rect x="28" y="28" width="54" height="54" rx="6"/>
      <rect x="36" y="36" width="38" height="38" rx="3" fill="#ffffff"/>
      <rect x="44" y="44" width="22" height="22" rx="2"/>
      <rect x="158" y="28" width="54" height="54" rx="6"/>
      <rect x="166" y="36" width="38" height="38" rx="3" fill="#ffffff"/>
      <rect x="174" y="44" width="22" height="22" rx="2"/>
      <rect x="28" y="158" width="54" height="54" rx="6"/>
      <rect x="36" y="166" width="38" height="38" rx="3" fill="#ffffff"/>
      <rect x="44" y="174" width="22" height="22" rx="2"/>
      <rect x="96" y="96" width="48" height="48" rx="8" fill="#2563EB"/>
      <text x="120" y="124" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="bold" font-size="13">UPI</text>
    </g>
  </svg>`);

export function compressQrImageToDataUrl(file: File, maxDimension = 440, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image file (PNG, JPG, WEBP)."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported."));
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}