import { OverlayIcon, kIconX } from '@reelkit/react';

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button aria-label="Close" onClick={onClose}>
      <OverlayIcon glyph={kIconX} size={24} />
    </button>
  );
}
