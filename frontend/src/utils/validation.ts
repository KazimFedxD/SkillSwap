export const ALLOWED_PROOF_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export const ALLOWED_PROOF_ACCEPT = ALLOWED_PROOF_MIMES.join(',');
export const MAX_PROOF_FILES = 5;
export const MAX_PROOF_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function getMaxExtraBonus(baseAiPoints: number): number {
  return Math.max(0, Math.min(baseAiPoints * 2, 100));
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateProofFiles(files: File[]): string | null {
  if (files.length > MAX_PROOF_FILES) {
    return `You can attach at most ${MAX_PROOF_FILES} files per proof submission.`;
  }

  for (const file of files) {
    if (file.size <= 0) {
      return `"${file.name}" is empty (0 bytes) and cannot be uploaded.`;
    }
    if (file.size > MAX_PROOF_FILE_BYTES) {
      return `"${file.name}" exceeds the 10 MB limit per file.`;
    }
    if (!(ALLOWED_PROOF_MIMES as readonly string[]).includes(file.type)) {
      return `"${file.name}" has unsupported format (${file.type || 'unknown'}). Allowed: JPG, PNG, WebP, or PDF.`;
    }
  }

  return null;
}

export function validateProofSubmission(files: File[], links: string[]): string | null {
  const fileError = validateProofFiles(files);
  if (fileError) return fileError;

  const validLinks = links.map((l) => l.trim()).filter(Boolean);
  if (files.length === 0 && validLinks.length === 0) {
    return 'Attach at least 1 valid file (JPG/PNG/WebP/PDF) or add at least 1 proof link.';
  }

  return null;
}

export function buildProofFormData(files: File[], links: string[], note: string): FormData {
  const formData = new FormData();

  for (const file of files) {
    formData.append('Files', file);
  }

  for (const link of links) {
    const trimmed = link.trim();
    if (trimmed) {
      formData.append('Links', trimmed);
    }
  }

  if (note.trim()) {
    formData.append('Note', note.trim());
  }

  return formData;
}

export function ensureExternalHref(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
