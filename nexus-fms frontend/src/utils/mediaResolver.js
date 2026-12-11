// Centralized Media Resolver utility for Nexus FMS Frontend
import { API_ORIGIN } from '../services/api';

const BACKEND_ORIGIN = API_ORIGIN || (import.meta.env.VITE_API_URL || 'https://nexusfmsbackend-production.up.railway.app/api/v1').replace(/\/api\/v1\/?$/, '');

/**
 * Resolves static media file paths (/uploads/photo.jpg) to the live Railway backend origin
 * or returns full URLs, blob URLs, and data URLs unchanged.
 */
export function resolveMediaUrl(path) {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    if (path.startsWith('http://') && !path.includes('localhost') && !path.includes('127.0.0.1')) {
      return path.replace('http://', 'https://');
    }
    return path;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${BACKEND_ORIGIN}${cleanPath}`;
}

/**
 * Ensures a filename has a valid extension (especially for iPhone / iOS uploads that might omit it).
 */
export function ensureValidFileName(fileName, defaultExt = 'jpg') {
  if (!fileName) return `file_${Date.now()}.${defaultExt}`;
  if (fileName.includes('.')) return fileName;
  return `${fileName}.${defaultExt}`;
}

export default resolveMediaUrl;
