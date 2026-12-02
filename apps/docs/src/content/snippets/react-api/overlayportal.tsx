import { useRef, type ReactNode } from 'react';
import { OverlayPortal, useBodyLock } from '@reelkit/react';

function MyOverlay({ isOpen, children }: { isOpen: boolean; children: ReactNode }) {
  useBodyLock(isOpen);
  if (!isOpen) return null;

  return (
    <OverlayPortal>
      <div role="dialog" aria-modal="true" className="my-overlay">
        {children}
      </div>
    </OverlayPortal>
  );
}

// Render into a themed wrapper instead of document.body.
function App() {
  const themeRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={themeRef} className="app-theme">
      <OverlayPortal container={() => themeRef.current}>
        <div className="my-overlay">Inherits the wrapper's font</div>
      </OverlayPortal>
    </div>
  );
}
