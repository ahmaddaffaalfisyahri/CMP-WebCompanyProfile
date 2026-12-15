import { useEffect, useMemo, useState } from 'react';
import { API } from '../utils/api.js';
import { getBundledProjects, publicApiEnabled } from '../utils/websiteSettings.js';

const validImage = value => typeof value === 'string' && /^\/(?:cmp|uploads)\/[a-zA-Z0-9_.-]+$/.test(value);

export default function usePublicProjects(photos) {
  const [apiProjects, setApiProjects] = useState(null);
  useEffect(() => {
    if (!publicApiEnabled) return;
    const controller = new AbortController();
    fetch(`${API}/projects`, { signal: controller.signal }).then(res => { if (!res.ok) throw new Error('Project service unavailable'); return res.json(); }).then(data => {
      if (!Array.isArray(data) || !data.every(p => p.id != null && typeof p.title === 'string' && typeof p.category === 'string' && Array.isArray(p.images))) throw new Error('Invalid projects');
      setApiProjects(data.map(p => ({ ...p, images: p.images.filter(validImage) })));
    }).catch(() => { /* Retain the documented CMP portfolio when the API is unavailable. */ });
    return () => controller.abort();
  }, []);
  const fallbackProjects = useMemo(() => getBundledProjects(photos), [photos]);
  return apiProjects ?? fallbackProjects;
}
