import type { ReactNode } from 'react';
import { createOverlayIcons, kIconX } from '@reelkit/react';

type MyIconKey = 'close';

const { IconsContext, Icon } = createOverlayIcons<MyIconKey>({
  close: { glyph: kIconX, size: 24 },
});

function CloseButton({ icon, onClose }: { icon?: ReactNode; onClose: () => void }) {
  return (
    <button aria-label="Close" onClick={onClose}>
      <Icon name="close" icon={icon} />
    </button>
  );
}

function MyOverlay({
  icons,
  onClose,
}: {
  icons?: Partial<Record<MyIconKey, ReactNode>>;
  onClose: () => void;
}) {
  return (
    <IconsContext.Provider value={icons}>
      <div role="dialog" aria-modal="true">
        <CloseButton onClose={onClose} />
      </div>
    </IconsContext.Provider>
  );
}
