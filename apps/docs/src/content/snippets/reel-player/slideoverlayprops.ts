interface SlideOverlayProps {
  author?: { name: string; avatar: string };
  description?: string;
  likes?: number;
  likeIcon?: ReactNode; // wins over the overlay's icons.like
}
