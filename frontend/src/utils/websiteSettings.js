import { API, getAuthHeaders } from './api.js';
import content from '../components/cmp/content.json';

export const publicApiEnabled = import.meta.env.VITE_CMP_API_ENABLED === 'true';

export function projectPhotoSlot(projectId, index) {
  return `${projectId}-${index}`;
}

export function getBundledProjects(photos) {
  return content.projects.map(project => ({
    ...project,
    images: project.images.map((original, index) => photos[projectPhotoSlot(project.id, index)] || original),
  }));
}

async function readResult(response, fallback) {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) throw new Error(data?.error || fallback);
  return data.data;
}

export async function readAppearance(signal) {
  const response = await fetch(`${API}/settings/appearance`, { signal });
  const appearance = await readResult(response, 'Pengaturan tampilan belum bisa dimuat.');
  if (!appearance?.text || !appearance?.photos) throw new Error('Format pengaturan tampilan tidak valid.');
  return appearance;
}

export async function readLegacyContact(signal) {
  if (!publicApiEnabled) return {};
  const response = await fetch(`${API}/settings`, { signal });
  const { contact } = await readResult(response, 'Informasi kontak belum bisa dimuat.');
  if (!['address', 'phone', 'email'].every(key => typeof contact?.[key] === 'string' && contact[key].trim())) return {};
  const { address, phone, email } = contact;
  return { address, phone, email };
}

export async function saveAppearance(appearance) {
  const response = await fetch(`${API}/settings/appearance`, {
    method: 'PUT',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(appearance),
  });
  return readResult(response, 'Pengaturan tampilan gagal disimpan.');
}

export async function uploadAppearancePhotos(files) {
  const body = new FormData();
  for (const file of files) body.append('images', file);
  const response = await fetch(`${API}/upload`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.urls?.length !== files.length) {
    throw new Error('Foto gagal diunggah. Periksa koneksi dan ukuran file.');
  }
  return result.urls;
}
