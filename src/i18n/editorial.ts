import {LOCALES, type Locale} from '../domain/contracts';

const text = {
  tonight: ['Tonight’s drink', '今晚的一杯', 'Le verre du soir', 'Der Drink des Abends', 'La copa de hoy', '오늘 밤의 한 잔', '今夜の一杯', 'Il drink di stasera'],
  coverLink: ['See the {name} recipe', '看{name}的配方', 'Voir la recette · {name}', 'Zum Rezept · {name}', 'Ver la receta · {name}', '{name} 레시피 보기', '{name} のレシピを見る', 'Vedi la ricetta · {name}'],
  archive: ['From the archive', '翻阅酒谱', 'Dans les archives', 'Aus dem Archiv', 'Del archivo', '아카이브에서', 'アーカイブから', 'Dall’archivio'],
  archiveHint: ['Three picks on each visit', '每次进入换三杯', 'Trois choix à chaque visite', 'Drei Empfehlungen pro Besuch', 'Tres opciones en cada visita', '방문할 때마다 세 잔', '訪れるたびに3杯', 'Tre proposte a ogni visita'],
  index: ['Cocktail index', '全部酒单', 'Index des cocktails', 'Cocktailregister', 'Índice de cócteles', '칵테일 색인', 'カクテル索引', 'Indice dei cocktail'],
  catalogueSize: ['{name} sourced recipes', '{name} 杯有来源的配方', '{name} recettes sourcées', '{name} Rezepte mit Quellen', '{name} recetas con fuentes', '출처가 있는 레시피 {name}개', '出典のあるレシピ {name} 件', '{name} ricette con fonti'],
  results: ['Matches', '杯符合', 'résultats', 'Treffer', 'resultados', '개 결과', '件の結果', 'risultati'],
  relevance: ['By relevance', '按相关性', 'Par pertinence', 'Nach Relevanz', 'Por relevancia', '관련도순', '関連度順', 'Per rilevanza'],
  name: ['By name', '按名称', 'Par nom', 'Nach Name', 'Por nombre', '이름순', '名前順', 'Per nome'],
  grid: ['Grid', '酒卡', 'Grille', 'Raster', 'Cuadrícula', '격자', 'グリッド', 'Griglia'],
  list: ['Index', '索引', 'Index', 'Register', 'Índice', '목록', '索引', 'Indice'],
  available: ['Only what I can make', '只看我能调的', 'Seulement ce que je peux faire', 'Nur was ich mixen kann', 'Solo lo que puedo preparar', '만들 수 있는 것만', '作れるものだけ', 'Solo quelli che posso fare'],
  cabinetUnavailable: ['Cabinet unavailable', '酒柜暂不可用', 'Bar maison indisponible', 'Hausbar nicht verfügbar', 'Bar no disponible', '술장을 사용할 수 없음', '酒棚を利用できません', 'Dispensa non disponibile'],
  remove: ['Remove', '移除', 'Retirer', 'Entfernen', 'Quitar', '제거', '削除', 'Rimuovi'],
  ready: ['Can make', '可调制', 'Réalisable', 'Mixbar', 'Se puede preparar', '만들 수 있음', '作れます', 'Preparabile'],
} as const satisfies Record<string, readonly [string, string, string, string, string, string, string, string]>;

export function editorialText(locale: Locale, key: keyof typeof text, name = '') {
  return (text[key][LOCALES.indexOf(locale)] ?? text[key][0]).replace('{name}', () => name);
}
