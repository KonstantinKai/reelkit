import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import {
  SoundProvider,
  kIconVolume2,
  kIconVolumeX,
  kIconX,
} from '@reelkit/react';
import PlayerControls, { CloseButton, SoundButton } from './PlayerControls';
import { ReelPlayerIconsContext } from './icons';

const renderWithSound = (props: {
  showSound?: boolean;

  soundDisabled?: boolean;

  onClose: () => void;
}) =>
  render(
    <SoundProvider>
      <PlayerControls {...props} />
    </SoundProvider>,
  );

describe('PlayerControls', () => {
  describe('close button', () => {
    it('always renders close button', () => {
      renderWithSound({ onClose: vi.fn() });

      expect(screen.getByLabelText('Close')).toBeTruthy();
    });

    it('calls onClose when close button is clicked', () => {
      const onClose = vi.fn();
      renderWithSound({ onClose });

      fireEvent.click(screen.getByLabelText('Close'));

      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe('sound button', () => {
    it('is not rendered when showSound is false', () => {
      renderWithSound({ onClose: vi.fn(), showSound: false });

      expect(screen.queryByLabelText('Unmute')).not.toBeTruthy();
      expect(screen.queryByLabelText('Mute')).not.toBeTruthy();
    });

    it('is not rendered by default (showSound defaults to false)', () => {
      renderWithSound({ onClose: vi.fn() });

      expect(screen.queryByLabelText('Unmute')).not.toBeTruthy();
    });

    it('renders when showSound is true', () => {
      renderWithSound({ onClose: vi.fn(), showSound: true });

      // Default muted=true, so label should be "Unmute"
      expect(screen.getByLabelText('Unmute')).toBeTruthy();
    });

    it('shows correct aria-label for muted state', () => {
      renderWithSound({ onClose: vi.fn(), showSound: true });

      // Initially muted=true
      expect(screen.getByLabelText('Unmute')).toBeTruthy();
    });

    it('toggles muted state on click', () => {
      renderWithSound({ onClose: vi.fn(), showSound: true });

      // Initially muted, so "Unmute" is shown
      fireEvent.click(screen.getByLabelText('Unmute'));

      // After toggle, now unmuted, so "Mute" is shown
      expect(screen.getByLabelText('Mute')).toBeTruthy();
    });

    it('does not toggle when soundDisabled is true', () => {
      renderWithSound({
        onClose: vi.fn(),
        showSound: true,
        soundDisabled: true,
      });

      const soundBtn = screen.getByLabelText('Unmute');
      fireEvent.click(soundBtn);

      // Should still show "Unmute" (no toggle happened)
      expect(screen.getByLabelText('Unmute')).toBeTruthy();
    });

    it('sets aria-disabled attribute when soundDisabled', () => {
      renderWithSound({
        onClose: vi.fn(),
        showSound: true,
        soundDisabled: true,
      });

      const soundBtn = screen.getByLabelText('Unmute');
      expect(soundBtn.getAttribute('aria-disabled')).toBe('true');
    });
  });
});

describe('control icons', () => {
  const drawnGlyph = (root: Element) =>
    Array.from(root.querySelectorAll('svg path')).map((p) =>
      p.getAttribute('d'),
    );

  it('draws the default close and sound icons at their usual sizes', () => {
    renderWithSound({ onClose: vi.fn(), showSound: true });

    const close = screen.getByLabelText('Close');
    expect(drawnGlyph(close)).toEqual([...kIconX]);
    expect(close.querySelector('svg')!.getAttribute('width')).toBe('24');
    expect(close.querySelector('svg')!.getAttribute('aria-hidden')).toBe(
      'true',
    );

    const sound = screen.getByLabelText('Unmute');
    expect(drawnGlyph(sound)).toEqual([...kIconVolumeX]);
    expect(sound.querySelector('svg')!.getAttribute('width')).toBe('22');
    fireEvent.click(sound);
    expect(drawnGlyph(screen.getByLabelText('Mute'))).toEqual([
      ...kIconVolume2,
    ]);
  });

  it('swaps the sound icon per state, keeping the default for the state not overridden', () => {
    render(
      <SoundProvider>
        <SoundButton soundOffIcon={<i data-testid="muted" />} />
      </SoundProvider>,
    );

    expect(screen.getByLabelText('Unmute').firstElementChild).toBe(
      screen.getByTestId('muted'),
    );
    fireEvent.click(screen.getByLabelText('Unmute'));
    expect(screen.queryByTestId('muted')).toBeNull();
    expect(drawnGlyph(screen.getByLabelText('Mute'))).toEqual([
      ...kIconVolume2,
    ]);
  });

  it('inherits icons from the surrounding overlay, with the button’s own icon winning', () => {
    render(
      <ReelPlayerIconsContext.Provider
        value={{
          close: <i data-testid="overlay-close" />,
          soundOff: <i data-testid="overlay-muted" />,
        }}
      >
        <SoundProvider>
          <CloseButton onClick={vi.fn()} />
          <CloseButton
            onClick={vi.fn()}
            className="own"
            icon={<i data-testid="own-close" />}
          />
          <SoundButton />
        </SoundProvider>
      </ReelPlayerIconsContext.Provider>,
    );

    expect(screen.getByTestId('overlay-close')).toBeTruthy();
    expect(document.querySelector('.own')!.firstElementChild).toBe(
      screen.getByTestId('own-close'),
    );
    expect(screen.getByTestId('overlay-muted')).toBeTruthy();
  });
});
