import { useRef } from 'react';
import { LightboxOverlay } from '@reelkit/react-lightbox';

function Gallery() {
  const themeRef = useRef<HTMLDivElement>(null);

  return (
    // The element that carries your font and theme variables.
    <div ref={themeRef} className="app-theme">
      <LightboxOverlay
        isOpen={isOpen}
        images={images}
        onClose={close}
        portalContainer={() => themeRef.current}
      />
    </div>
  );
}
