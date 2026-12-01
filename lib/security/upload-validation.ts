import { v4 as uuidv4 } from "uuid";

/**
 * Image Upload Security Validator (SECURITY_MODEL.md §5 & THREAT_MODEL.md T3)
 * Validates MIME types, binary magic bytes, file size bounds, and path-traversal safety.
 */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_UPLOAD_BYTES = 16;

export type SupportedImageMime = "image/jpeg" | "image/png" | "image/webp";

const ALLOWED_MIME_TYPES = new Set<string>([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export interface UploadValidationResult {
  valid: boolean;
  statusCode?: 400 | 413;
  errorCode?: "VALIDATION_ERROR" | "PAYLOAD_TOO_LARGE" | "UNSUPPORTED_MEDIA_TYPE";
  message?: string;
  detectedMime?: SupportedImageMime;
  sanitizedFilename?: string;
  ephemeralObjectKey?: string;
}

/**
 * Inspects leading magic bytes to detect true binary format regardless of client extension or Content-Type.
 */
export function detectImageMagicBytes(bytes: Uint8Array): SupportedImageMime | null {
  if (!bytes || bytes.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" at 0..3 and "WEBP" at 8..11
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * Rejects executable signatures or embedded markup masquerading as images.
 */
function hasDangerousHeaderSignature(bytes: Uint8Array): boolean {
  const headAscii = Buffer.from(bytes.slice(0, Math.min(bytes.length, 256)))
    .toString("utf8")
    .trimStart()
    .toLowerCase();

  // Executables (PE 'MZ', ELF '\x7fELF', Shebang '#!')
  if (
    (bytes[0] === 0x4d && bytes[1] === 0x5a) ||
    (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) ||
    headAscii.startsWith("#!")
  ) {
    return true;
  }

  // SVG / HTML / Script / XML payloads
  if (
    headAscii.startsWith("<svg") ||
    headAscii.startsWith("<html") ||
    headAscii.startsWith("<!doctype") ||
    headAscii.startsWith("<?xml") ||
    headAscii.includes("<script")
  ) {
    return true;
  }

  return false;
}

/**
 * Prevents path traversal by stripping directory separators and returning a safe basename.
 */
export function sanitizeUploadFilename(filename: string): string {
  const normalized = (filename || "upload.jpg").replace(/\0/g, "");
  const parts = normalized.split(/[/\\]/);
  const base = parts[parts.length - 1] || "upload";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "upload";
}

/**
 * Performs comprehensive security validation on an uploaded user photo.
 */
export function validateUploadedImage(input: {
  bytes: Uint8Array;
  declaredMime?: string | null;
  filename?: string | null;
  maxBytes?: number;
}): UploadValidationResult {
  const maxBytes = input.maxBytes ?? MAX_UPLOAD_BYTES;
  const rawName = input.filename || "";

  if (rawName.includes("..") || rawName.includes("/") || rawName.includes("\\") || rawName.includes("\0")) {
    // Reject explicit path traversal attempts cleanly rather than trusting path segments
    if (rawName.includes("..")) {
      return {
        valid: false,
        statusCode: 400,
        errorCode: "VALIDATION_ERROR",
        message: "Invalid filename: path traversal sequences are not permitted.",
      };
    }
  }

  if (!input.bytes || input.bytes.byteLength < MIN_UPLOAD_BYTES) {
    return {
      valid: false,
      statusCode: 400,
      errorCode: "VALIDATION_ERROR",
      message: "Uploaded image file is empty or corrupt.",
    };
  }

  if (input.bytes.byteLength > maxBytes) {
    return {
      valid: false,
      statusCode: 413,
      errorCode: "PAYLOAD_TOO_LARGE",
      message: `Image exceeds the maximum permitted size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }

  if (hasDangerousHeaderSignature(input.bytes)) {
    return {
      valid: false,
      statusCode: 400,
      errorCode: "UNSUPPORTED_MEDIA_TYPE",
      message: "Rejected potentially dangerous or active content payload (SVG/HTML/executable).",
    };
  }

  const detectedMime = detectImageMagicBytes(input.bytes);
  if (!detectedMime) {
    return {
      valid: false,
      statusCode: 400,
      errorCode: "UNSUPPORTED_MEDIA_TYPE",
      message: "Unsupported or invalid image binary format. Upload a valid JPEG, PNG, or WebP photograph.",
    };
  }

  if (input.declaredMime) {
    const normalizedDeclared = input.declaredMime.toLowerCase().split(";")[0].trim();
    if (!ALLOWED_MIME_TYPES.has(normalizedDeclared)) {
      return {
        valid: false,
        statusCode: 400,
        errorCode: "UNSUPPORTED_MEDIA_TYPE",
        message: `Unsupported MIME type '${normalizedDeclared}'. Permitted formats: JPEG, PNG, WebP.`,
      };
    }
    const mappedDeclared = normalizedDeclared === "image/jpg" ? "image/jpeg" : normalizedDeclared;
    if (mappedDeclared !== detectedMime) {
      return {
        valid: false,
        statusCode: 400,
        errorCode: "UNSUPPORTED_MEDIA_TYPE",
        message: `File extension/MIME (${normalizedDeclared}) does not match actual binary signature (${detectedMime}).`,
      };
    }
  }

  const ext = detectedMime === "image/jpeg" ? "jpg" : detectedMime === "image/png" ? "png" : "webp";

  return {
    valid: true,
    detectedMime,
    sanitizedFilename: sanitizeUploadFilename(rawName),
    ephemeralObjectKey: `tmp/identify/${uuidv4()}.${ext}`,
  };
}
