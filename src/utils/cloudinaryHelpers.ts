export function optimizeCloudinaryUrl(original: string, transformations = 'f_auto,q_auto'): string {
  if (!original || !original.includes('res.cloudinary.com')) return original;

  // Split requested transformations and filter out ones already in the URL
  const newParams = transformations.split(',').filter((t) => !original.includes(t));
  if (newParams.length === 0) return original;

  const afterUpload = original.indexOf('/upload/') + '/upload/'.length;
  const hasExistingTransforms = !/^v\d/.test(original.slice(afterUpload));

  if (hasExistingTransforms) {
    // Append new params to existing transform chain
    const nextSlash = original.indexOf('/', afterUpload);
    return original.slice(0, nextSlash) + ',' + newParams.join(',') + original.slice(nextSlash);
  }

  return original.replace('/upload/', `/upload/${newParams.join(',')}/`);
}

export function getCloudinaryFallbackUrls(original: string): string[] {
  if (!original || !original.includes('res.cloudinary.com')) return [original];

  const candidates = new Set<string>([original]);
  const withoutVersion = original.replace(/\/v\d+(?=\/)/, '');
  candidates.add(withoutVersion);

  const stripExt = (url: string) =>
    url.replace(/\.(webp|jpg|jpeg|png|gif|avif|heic|tiff|bmp)(?=([?#].*)?$)/i, '');
  candidates.add(stripExt(original));
  candidates.add(stripExt(withoutVersion));

  return Array.from(candidates).filter(Boolean);
}

/** A still from a Cloudinary video, `at` seconds in, as an image for a poster or thumbnail. */
export function cloudinaryVideoPoster(video: string, at = 3, width = 900): string {
  return optimizeCloudinaryUrl(video, `so_${at},w_${width},f_auto,q_auto`).replace(
    /\.(mp4|mov|webm)$/i,
    '.jpg'
  );
}

/** A short, silent, small cut of a Cloudinary video, for previews that play on hover. */
export function cloudinaryVideoPreview(video: string, at = 3, seconds = 6): string {
  return optimizeCloudinaryUrl(video, `so_${at},du_${seconds},w_640,ac_none,q_auto`);
}
