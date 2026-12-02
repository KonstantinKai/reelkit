import { ReelPlayerOverlay, CloseButton, SoundButton } from '@reelkit/react-reel-player';
import { Cross, Heart, Speaker, SpeakerOff } from './my-icons';

// Rendered as given: size each icon yourself
<ReelPlayerOverlay
  isOpen={isOpen}
  onClose={handleClose}
  content={content}
  icons={{
    close: <Cross size={24} />,
    like: <Heart size={16} />,
    soundOn: <Speaker size={22} />,
    soundOff: <SpeakerOff size={22} />,
  }}
/>

// Buttons in renderControls pick up the overlay's `icons`;
// a button's own icon prop wins over them
<ReelPlayerOverlay
  isOpen={isOpen}
  onClose={handleClose}
  content={content}
  icons={{ soundOn: <Speaker size={22} />, soundOff: <SpeakerOff size={22} /> }}
  renderControls={({ onClose }) => (
    <>
      <CloseButton onClick={onClose} icon={<Cross size={28} />} />
      <SoundButton />
    </>
  )}
/>
