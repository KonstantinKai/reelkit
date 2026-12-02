type ReelPlayerIconKey =
  | 'close'
  | 'prev' // vertical feed arrows
  | 'next'
  | 'nestedPrev' // arrows of a multi-media post
  | 'nestedNext'
  | 'soundOn'
  | 'soundOff'
  | 'like'
  | 'error';

type ReelPlayerIcons = Partial<Record<ReelPlayerIconKey, ReactNode>>;
