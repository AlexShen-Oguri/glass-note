export const colors = {
  background: '#F3EDE3',
  panel: '#F8F4EC',
  raised: '#ECE4D7',
  paperDeep: '#E3D8C6',
  border: 'rgba(30,28,26,.14)',
  ruleStrong: 'rgba(30,28,26,.26)',
  controlBorder: '#837769',
  text: '#1E1C1A',
  secondary: '#55504A',
  muted: '#655E56',
  accent: '#1F3A93',
  onAccent: '#F6F1E8',
  accentSoft: 'rgba(31,58,147,.08)',
  danger: '#632E27',
  scrim: 'rgba(30,28,26,.42)',
  paperVeil: 'rgba(243,237,227,.86)',
  photoMat: '#FFFFFF',
};

export const guidedOptionColors = ['#9C732B', '#A24E53', '#816192', '#4B735B', '#9B532D', '#704F3D'] as const;

// Editorial surfaces use quiet corners; circles are reserved for controls.
export const radii = {small: 2, medium: 4, large: 8, pill: 999};
export const typography = {
  latinDisplay: '"Bodoni Moda", Georgia, serif',
  chineseDisplay: '"Glass Notes Han Serif", "Songti SC", "STSong", SimSun, serif',
  chineseBody: '"Glass Notes Han Serif", "Songti SC", "STSong", SimSun, Georgia, serif',
  label: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  display: 'var(--gn-display, Georgia), serif',
  body: 'var(--gn-body, Georgia), serif',
};

export const editorialLayout = {
  phoneMax: 760,
  wideMin: 1200,
  touchTarget: 44,
  gutter: {phone: 20, middle: 32, wide: 64},
};

export const editorialType = {
  caption: 12,
  metadata: 13,
  dataLabel: 14,
  control: 15,
  compactControl: 14,
  body: 16,
  navigation: 18,
  dataValue: 18,
  decorative: 11,
};

export const editorialPill = {
  button: {
    height: editorialLayout.touchTarget,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderRadius: radii.pill,
    borderColor: colors.controlBorder,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 0,
  },
  label: {
    fontFamily: typography.body,
    fontSize: editorialType.control,
    lineHeight: 19,
    textAlign: 'center',
    color: colors.accent,
  },
  primary: {backgroundColor: colors.accent, borderColor: colors.accent},
} as const;

export const editorialTextAction = {
  button: {minHeight: editorialLayout.touchTarget, minWidth: editorialLayout.touchTarget, flexGrow: 1,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 3, borderWidth: 0,
    backgroundColor: 'transparent'},
  label: {fontFamily: typography.body, color: colors.accent, fontSize: editorialType.control, lineHeight: 19, textAlign: 'center', whiteSpace: 'nowrap'},
} as const;
