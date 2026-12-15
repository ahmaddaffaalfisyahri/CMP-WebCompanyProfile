import { useId } from 'react';
import { originalClientLogo } from '../../utils/websiteContent.js';
import { imageUrl } from '../../utils/api.js';
import './client-logos.css';

export function ClientLogoArt({ source, original, name, scale }) {
  const imageProps = {
    src: source,
    loading: 'lazy',
    decoding: 'async',
    onError: event => {
      if (original && event.currentTarget.getAttribute('src') !== original) event.currentTarget.src = original;
    },
  };
  return (
    <div className="client-logo-art" style={scale && scale !== 100 ? { transform: `scale(${scale / 100})` } : undefined}>
      <img {...imageProps} className="client-logo-original" alt="" aria-hidden="true" />
      <img {...imageProps} className="client-logo-monochrome" alt={name || 'Logo klien baru'} />
    </div>
  );
}

export function ClientLogoFilter({ id }) {
  return (
    <svg width="0" height="0" className="client-logo-filters" aria-hidden="true" focusable="false">
      <filter id={id} colorInterpolationFilters="sRGB">
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -.2126 -.7152 -.0722 0 1" result="whiteInk" />
        <feComponentTransfer in="whiteInk" result="inkContrast">
          <feFuncA type="linear" slope="3.5" intercept="-.75" />
        </feComponentTransfer>
        <feComposite in="inkContrast" in2="SourceAlpha" operator="in" />
      </filter>
    </svg>
  );
}

export function ClientLogoPanel({ title, description, items, photos, preview = false }) {
  const filterId = useId();
  const Heading = preview ? 'h5' : 'h2';

  return (
    <div className={`client-logo-panel${preview ? ' client-logo-panel--preview' : ''}`} style={{ '--client-logo-white': `url("#${filterId}")` }}>
      <ClientLogoFilter id={filterId} />
      <header className="client-logo-heading">
        <Heading id={preview ? undefined : 'client-logos-heading'} className="client-logo-title">{title}</Heading>
        {description && <p className="client-logo-description">{description}</p>}
      </header>
      {items.length ? (
        <ol className="client-logo-grid" aria-label={title}>
          {items.map(({ id, name, scale }) => {
            const original = originalClientLogo(id);
            const source = imageUrl(photos[`client_${id}`]) || original;

            return (
              <li key={id} className="client-logo-card">
                {source ? (
                  <ClientLogoArt source={source} original={original} name={name} scale={scale} />
                ) : <span>{name || 'Klien baru'}</span>}
              </li>
            );
          })}
        </ol>
      ) : <p className="client-logo-empty">Belum ada logo klien.</p>}
    </div>
  );
}

export default function ClientLogos({ title, description, items, photos }) {
  return (
    <section id="clients" className="client-logos" aria-labelledby="client-logos-heading">
      <div className="wrap">
        <ClientLogoPanel title={title} description={description} items={items} photos={photos} />
      </div>
    </section>
  );
}
