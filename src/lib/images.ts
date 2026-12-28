export function optimizeCloudinaryUrl(
  url: string | null | undefined,
  width: number = 1200,
  extraTransforms?: string
): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  const [prefix, rest] = url.split('/upload/');
  if (!rest) return url;
  if (/^(f_auto|q_auto|w_\d+)/.test(rest)) {
    return url;
  }
  const transforms = ['f_auto', 'q_auto', 'c_limit', `w_${width}`];
  if (extraTransforms) {
    transforms.push(extraTransforms);
  }
  return `${prefix}/upload/${transforms.join(',')}/${rest}`;
}

export function optimizeCloudinaryThumbnail(
  url: string | null | undefined,
  size: number = 450
): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  const [prefix, rest] = url.split('/upload/');
  if (!rest) return url;
  if (/^(f_auto|q_auto|w_\d+|c_fill)/.test(rest)) {
    return url;
  }
  return `${prefix}/upload/f_auto,q_auto:good,c_fill,g_auto,w_${size},h_${size},e_sharpen:50/${rest}`;
}
