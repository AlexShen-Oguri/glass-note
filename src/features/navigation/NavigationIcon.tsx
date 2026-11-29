import React from 'react';
import {colors} from '../../theme/tokens';

const paths = {
  explore: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.8-12.8-2 5.6-5.6 2 2-5.6 5.6-2Z',
  cabinet: 'M5 4h14v16H5zM5 12h14M10.5 8h3m-3 8h3',
  professional: 'M4 18.5 18.5 4l2 2L6 20.5l-2 .5.5-2ZM13 9.5l2 2m-5 .9 1.5 1.5m-4 1 2 2',
  my: 'M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1m-7-9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  search: 'M15.5 15.5 20 20m-3-9.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z',
  pause: 'M9 5v14m6-14v14',
  play: 'm8 5 11 7-11 7V5Z',
} as const;

export function NavigationIcon({name, active = false}: {name: keyof typeof paths; active?: boolean}) {
  return <svg aria-hidden="true" focusable="false" width={20} height={20} viewBox="0 0 24 24"
    fill="none" stroke={active ? colors.accent : colors.secondary} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
