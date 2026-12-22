import { LEGACY_IMAGE_MAP } from "./legacy-image-map";

const CLOUDINARY_UPLOAD_RE = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/i;

/**
 * Normalizes and optimizes public image URLs for faster delivery.
 * - Upgrades known legacy i.ibb.co URLs to migrated Cloudinary WebP URLs
 * - Trims stray whitespace and upgrades http:// Cloudinary URLs to https://
 * - Injects automatic format/quality/width transforms (`f_auto,q_auto`) when absent
 * - Leaves local paths, data/blob URLs, SVGs, and already-transformed URLs intact
 */
export function optimizeImageUrl(url, { width } = {}) {
  if (typeof url !== "string") return "";

  let clean = url.trim();
  if (!clean) return "";

  if (LEGACY_IMAGE_MAP[clean]) {
    clean = LEGACY_IMAGE_MAP[clean];
  } else if (clean.endsWith(".pngc")) {
    const fixed = clean.slice(0, -1);
    clean = LEGACY_IMAGE_MAP[fixed] || fixed;
  }

  if (
    clean.startsWith("/") ||
    clean.startsWith("data:") ||
    clean.startsWith("blob:")
  ) {
    return clean;
  }

  const match = clean.match(CLOUDINARY_UPLOAD_RE);
  if (!match) {
    return clean;
  }

  const prefix = match[1].replace(/^http:\/\//i, "https://");
  const rest = match[2];

  // Skip SVG assets or URLs that already declare Cloudinary transforms (first segment has commas or v\d+ isn't first)
  const firstSegment = rest.split("/")[0] || "";
  const isVersionOrAssetPath = /^v\d+$/.test(firstSegment) || !firstSegment.includes(",");
  const hasExplicitTransforms =
    firstSegment.includes(",") ||
    /^(?:[a-z]{1,3}_[^/]+)(?:,[a-z]{1,3}_[^/]+)*$/i.test(firstSegment);

  if (/\.svg(?:$|\?)/i.test(rest) || (hasExplicitTransforms && !isVersionOrAssetPath)) {
    return `${prefix}${rest}`;
  }

  const transforms = ["f_auto", "q_auto"];
  if (Number.isFinite(width) && width > 0) {
    transforms.push(`w_${Math.round(width)}`, "c_limit");
  }

  return `${prefix}${transforms.join(",")}/${rest}`;
}
