import React from 'react';
import {Link} from 'expo-router';
import {Pressable, Text} from 'react-native';

import type {Locale} from '../../domain/contracts';
import {backupText} from '../../i18n/backup';
import {editorialPill} from '../../theme/tokens';

export function MyRecipeAction({versionId, locale}: {versionId: string; locale: Locale}) {
  return (
    <Link href={{pathname: '/my-recipes', params: {fromVersion: versionId}} as never} asChild>
      <Pressable accessibilityRole="link" style={editorialPill.button}>
        <Text style={editorialPill.label}>{backupText(locale, 'adapt')}</Text>
      </Pressable>
    </Link>
  );
}
