interface SoundButtonProps {
  disabled?: boolean;
  soundOnIcon?: ReactNode; // wins over the overlay's icons.soundOn
  soundOffIcon?: ReactNode; // wins over the overlay's icons.soundOff
  className?: string;
  style?: React.CSSProperties;
}
