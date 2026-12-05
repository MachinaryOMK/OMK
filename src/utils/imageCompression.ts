const MAX_AVATAR_FILE_SIZE = 15 * 1024 * 1024;
const MAX_AVATAR_DATA_SIZE = 180 * 1024;

const canvasToBlob = (canvas: HTMLCanvasElement, quality: number): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('تصویر قابل فشرده‌سازی نیست.'))),
      'image/jpeg',
      quality
    );
  });

const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('خواندن تصویر ناموفق بود.'));
    };
    reader.onerror = () => reject(new Error('خواندن تصویر ناموفق بود.'));
    reader.readAsDataURL(blob);
  });

export const compressAvatarImage = async (file: File): Promise<string> => {
  if (!file.type.startsWith('image/')) {
    throw new Error('فقط فایل تصویری قابل انتخاب است.');
  }
  if (file.size > MAX_AVATAR_FILE_SIZE) {
    throw new Error('حجم تصویر باید کمتر از ۱۵ مگابایت باشد.');
  }

  const imageUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    const imageLoaded = new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('بازکردن تصویر ناموفق بود.'));
    });
    image.src = imageUrl;
    await imageLoaded;

    for (const maxDimension of [640, 480, 320]) {
      const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('مرورگر امکان پردازش تصویر را ندارد.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.78, 0.62, 0.48]) {
        const blob = await canvasToBlob(canvas, quality);
        if (blob.size <= MAX_AVATAR_DATA_SIZE) return blobToDataUrl(blob);
      }
    }

    throw new Error('حجم تصویر پس از فشرده‌سازی همچنان زیاد است.');
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
};
