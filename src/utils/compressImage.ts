const MAX_DATA_URL_LENGTH = 340_000;

export function compressImageForFirestore(
  file: File,
  initialMaxWidth = 640,
  initialQuality = 0.68
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const attempts: Array<{ width: number; quality: number }> = [
          { width: initialMaxWidth, quality: initialQuality },
          { width: 520, quality: 0.58 },
          { width: 420, quality: 0.48 },
        ];

        for (const attempt of attempts) {
          const scale = img.width > attempt.width ? attempt.width / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('CANVAS_UNAVAILABLE'));
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
          if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error('IMAGE_TOO_LARGE'));
      };
      img.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(file);
  });
}
