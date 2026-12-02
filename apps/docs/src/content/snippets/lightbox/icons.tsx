import { LightboxOverlay, CloseButton } from '@reelkit/react-lightbox';
import { ArrowLeft, ArrowRight, Cross } from './my-icons';

// Rendered as given: size each icon yourself
<LightboxOverlay
  isOpen={isOpen}
  images={images}
  onClose={handleClose}
  icons={{
    close: <Cross size={24} />,
    prev: <ArrowLeft size={32} />,
    next: <ArrowRight size={32} />,
  }}
/>

// A button's own icon prop wins over the overlay's `icons`
<LightboxOverlay
  isOpen={isOpen}
  images={images}
  onClose={handleClose}
  icons={{ close: <Cross size={24} /> }}
  renderControls={({ onClose }) => (
    <CloseButton onClick={onClose} icon={<Cross size={28} strokeWidth={3} />} />
  )}
/>
