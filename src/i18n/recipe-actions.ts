import type {Locale} from '../domain/contracts';

type RecipeActionsKey = 'moreActions' | 'hideMoreActions' | 'exactSource' | 'more' | 'tasteNote' | 'favorite' | 'favorited' | 'favoritePending' | 'favoriteRetry';

const copy: Record<RecipeActionsKey, Record<Locale, string>> = {
  moreActions: {
    en: 'More actions', zh: '更多操作', fr: 'Plus d’actions', de: 'Weitere Aktionen',
    es: 'Más acciones', ko: '추가 작업', ja: 'その他の操作', it: 'Altre azioni',
  },
  hideMoreActions: {
    en: 'Hide more actions', zh: '收起更多操作', fr: 'Masquer les actions', de: 'Weitere Aktionen ausblenden',
    es: 'Ocultar más acciones', ko: '추가 작업 닫기', ja: 'その他の操作を閉じる', it: 'Nascondi altre azioni',
  },
  more: {
    en: 'More', zh: '更多操作', fr: 'Plus', de: 'Mehr', es: 'Más', ko: '더 보기', ja: 'その他', it: 'Altro',
  },
  tasteNote: {
    en: 'Taste note', zh: '记录口味', fr: 'Mon avis', de: 'Notieren', es: 'Anotar', ko: '취향 기록', ja: '好みを記録', it: 'Annota',
  },
  favorite: {
    en: 'Save', zh: '收藏', fr: 'Favori', de: 'Merken', es: 'Guardar', ko: '저장', ja: '保存', it: 'Salva',
  },
  favorited: {
    en: 'Saved', zh: '已收藏', fr: 'En favori', de: 'Gemerkt', es: 'Guardado', ko: '저장됨', ja: '保存済み', it: 'Salvata',
  },
  favoritePending: {
    en: 'Saving…', zh: '保存中…', fr: 'En cours…', de: 'Speichere…', es: 'Guardando…', ko: '저장 중…', ja: '保存中…', it: 'In corso…',
  },
  favoriteRetry: {
    en: 'Retry', zh: '重试', fr: 'Réessayer', de: 'Erneut', es: 'Reintentar', ko: '다시 시도', ja: '再試行', it: 'Riprova',
  },
  exactSource: {
    en: 'Exact source version', zh: '确切来源版本', fr: 'Version source exacte', de: 'Genaue Quellversion',
    es: 'Versión exacta de la fuente', ko: '정확한 출처 버전', ja: '正確な出典版', it: 'Versione esatta della fonte',
  },
};

export function recipeActionsText(locale: Locale, key: RecipeActionsKey): string {
  return copy[key][locale];
}
