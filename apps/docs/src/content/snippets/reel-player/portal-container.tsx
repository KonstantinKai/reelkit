import { useRef, useState } from 'react';
import { ReelPlayerOverlay, type ContentItem } from '@reelkit/react-reel-player';
import '@reelkit/react-reel-player/styles.css';

function Feed({ content }: { content: ContentItem[] }) {
  const themeRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  return (
    // The element that carries your font and theme variables.
    <div ref={themeRef} className="app-theme">
      <button onClick={() => setIsOpen(true)}>Watch</button>
      <ReelPlayerOverlay
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        content={content}
        portalContainer={() => themeRef.current}
      />
    </div>
  );
}
