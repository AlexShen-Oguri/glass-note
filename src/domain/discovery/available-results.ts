import type {SearchResult} from '../contracts';

export function availableDiscoveryResults(results: readonly SearchResult[], versionIds: ReadonlySet<string>) {
  return results.flatMap(result => {
    const available = result.versionIds.filter(id => versionIds.has(id));
    const selectedVersionId = available.includes(result.selectedVersionId) ? result.selectedVersionId : available[0];
    return selectedVersionId ? [{...result, versionIds: available, selectedVersionId}] : [];
  });
}
