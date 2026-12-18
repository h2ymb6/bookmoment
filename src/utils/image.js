// 고른 이미지를 가운데 기준으로 잘라 작게 줄인 JPEG data URL로 만든다.
// (localStorage 용량을 아끼기 위해 표지는 2:3, 360×540px 정도로 저장)
export function resizeImage(file, { width, height, quality = 0.82 }) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('이미지 파일만 올릴 수 있어요.'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const target = width / height;
      let sw = img.width;
      let sh = img.height;
      if (sw / sh > target) sw = sh * target;
      else sh = sw / target;
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      c.getContext('2d').drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('사진을 읽지 못했어요. 다른 파일을 골라 주세요.'));
    };
    img.src = url;
  });
}
