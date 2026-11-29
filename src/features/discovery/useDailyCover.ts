import {useMemo} from 'react';
import {catalogue} from '../../content/catalogue';
import {dailyCoverIds} from '../../content/daylight-covers';
import {resolveDailyCover} from '../../domain/discovery/daily-cover';
import {recipeVersionBelongsTo} from '../../domain/recipe-version';
import {media} from '../../media';
import {daylightAssets} from '../../media/daylight';
import {useLocalCalendarDay} from '../../platform/useLocalCalendarDay';

const versionsById = new Map(catalogue.versions.map(version => [version.id, version]));
export const archiveCandidates = catalogue.cocktails.filter(cocktail => {
  const version = versionsById.get(cocktail.defaultVersionId);
  return Boolean(media[cocktail.id]?.uri && version && recipeVersionBelongsTo(version, cocktail));
});

export function useDailyCover() {
  const day = useLocalCalendarDay();
  const edition = useMemo(() => resolveDailyCover(dailyCoverIds, day, catalogue, id =>
    Boolean(media[id]?.uri && daylightAssets[id]?.wide && daylightAssets[id]?.tall)
  ), [day]);
  const coverId = edition?.coverId;
  return {
    day,
    coverId,
    cover: edition?.cover,
    coverAsset: coverId ? daylightAssets[coverId] : undefined,
  };
}
