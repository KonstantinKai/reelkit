import { useRef, useState } from 'react';
import {
  StoriesOverlay,
  StoriesRingList,
  type StoriesGroup,
} from '@reelkit/react-stories-player';
import '@reelkit/react-stories-player/styles.css';

function Stories({ groups }: { groups: StoriesGroup[] }) {
  const themeRef = useRef<HTMLDivElement>(null);
  const [groupIndex, setGroupIndex] = useState<number | null>(null);

  return (
    // The element that carries your font and theme variables.
    <div ref={themeRef} className="app-theme">
      <StoriesRingList groups={groups} onSelect={setGroupIndex} />
      <StoriesOverlay
        isOpen={groupIndex !== null}
        groups={groups}
        initialGroupIndex={groupIndex ?? 0}
        onClose={() => setGroupIndex(null)}
        portalContainer={() => themeRef.current}
      />
    </div>
  );
}
