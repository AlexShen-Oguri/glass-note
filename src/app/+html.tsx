import React, {type PropsWithChildren} from 'react';
import {ScrollViewStyleReset} from 'expo-router/html';
import {colors, typography} from '../theme/tokens';

const presentation = `
  :root {
    color-scheme: light;
    --gn-display: ${typography.latinDisplay};
    --gn-body: Georgia, serif;
  }
  html:lang(zh-Hans) {
    --gn-display: ${typography.chineseDisplay};
    --gn-body: ${typography.chineseBody};
  }
  html, body { background: ${colors.background}; color: ${colors.text}; }
  * { box-sizing: border-box; }
  button, input, select, textarea { font: inherit; }
  input, textarea { caret-color: ${colors.accent}; }
  ::selection { background: ${colors.accent}; color: ${colors.onAccent}; }
  a { color: inherit; }
  :is(a, button, [role="button"], [role="tab"], input, select, textarea):focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`;

export default function Html({children}: PropsWithChildren) {
  const baseUrl = process.env.EXPO_BASE_URL ?? '';
  return <html lang="en"><head>
    <meta charSet="utf-8" />
    <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content={colors.background} />
    <link rel="stylesheet" href={`${baseUrl}/fonts/editorial.css`} />
    <link rel="icon" href={`${baseUrl}/brand/favicon.ico?v=liquid-g-2`} sizes="any" />
    <link rel="icon" href={`${baseUrl}/brand/favicon.svg?v=liquid-g-2`} type="image/svg+xml" />
    <link rel="apple-touch-icon" href={`${baseUrl}/brand/apple-touch-icon.png?v=liquid-g-2`} sizes="180x180" />
    <meta name="robots" content="noindex,nofollow" />
    <meta name="description" content="Explore classic cocktails, follow your taste, and discover recipes with their sources." />
    <ScrollViewStyleReset />
    <style>{presentation}</style>
  </head><body>{children}</body></html>;
}
