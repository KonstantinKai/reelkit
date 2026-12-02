import { useRef, useState } from 'react';
import { LightboxOverlay, type LightboxItem } from '@reelkit/react-lightbox';
import '@reelkit/react-lightbox/styles.css';

function Gallery({ images }: { images: LightboxItem[] }) {
  const themeRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<number | null>(null);

  return (
    // The element that carries your font and theme variables.
    <div ref={themeRef} className="app-theme">
      {images.map((img, i) => (
        <img key={img.src} src={img.src} onClick={() => setIndex(i)} />
      ))}
      <LightboxOverlay
        isOpen={index !== null}
        images={images}
        initialIndex={index ?? 0}
        onClose={() => setIndex(null)}
        portalContainer={() => themeRef.current}
      />
    </div>
  );
}
