interface CloseButtonProps {
  onClick: () => void;
  icon?: ReactNode; // wins over the overlay's icons.close
  className?: string;
  style?: React.CSSProperties;
}
