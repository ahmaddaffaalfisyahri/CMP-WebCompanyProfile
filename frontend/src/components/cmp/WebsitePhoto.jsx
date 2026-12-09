import { imageUrl } from '../../utils/api.js';
import { originalSectionPhotos } from '../../utils/websiteContent.js';

export default function WebsitePhoto({ slot, photos, ...attributes }) {
  const original = originalSectionPhotos[slot];
  return <img
    {...attributes}
    src={imageUrl(photos[slot] || original)}
    onError={event => {
      if (event.currentTarget.getAttribute('src') !== original) event.currentTarget.src = original;
    }}
  />;
}
