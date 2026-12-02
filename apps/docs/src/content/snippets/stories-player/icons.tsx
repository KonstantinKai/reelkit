import { StoriesOverlay, StoryHeader } from '@reelkit/react-stories-player';
import { Cross, Pause, Play } from './my-icons';

// Rendered as given: size each icon yourself
<StoriesOverlay
  isOpen={isOpen}
  groups={groups}
  onClose={handleClose}
  icons={{
    close: <Cross size={24} />,
    play: <Play size={20} />,
    pause: <Pause size={20} />,
  }}
/>

// A StoryHeader in renderHeader picks up the overlay's `icons`;
// its own `icons` prop wins over them
<StoriesOverlay
  isOpen={isOpen}
  groups={groups}
  onClose={handleClose}
  icons={{ play: <Play size={20} />, pause: <Pause size={20} /> }}
  renderHeader={({ author, story, isPaused, onTogglePause, onClose }) => (
    <StoryHeader
      author={author}
      createdAt={story.createdAt}
      isPaused={isPaused}
      onTogglePause={onTogglePause}
      onClose={onClose}
      icons={{ close: <Cross size={28} /> }}
    />
  )}
/>
