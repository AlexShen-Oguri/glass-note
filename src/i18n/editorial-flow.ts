import {LOCALES, type Locale} from '../domain/contracts';

const copy = {
  closest: ['Closest match so far','目前最接近的一杯','Le choix le plus proche','Der passendste Drink','La copa más afín','지금 가장 가까운 한 잔','今いちばん近い一杯','Il drink più vicino'],
  matching: ['{count} matching recipes','{count} 杯符合','{count} recettes correspondantes','{count} passende Rezepte','{count} recetas coinciden','일치하는 레시피 {count}개','該当するレシピ {count} 件','{count} ricette corrispondenti'],
  showingOneMatch: ['Here is one drink that suits your taste.', '按你的口味，先推荐 1 杯。', 'Voici une suggestion qui correspond à vos goûts.', 'Hier ist ein Drink, der zu deinem Geschmack passt.', 'Te mostramos una copa que encaja con tus gustos.', '취향에 맞는 한 잔을 먼저 보여 드립니다.', 'お好みに合う一杯をご紹介します。', 'Ecco un drink adatto ai tuoi gusti.'],
  showingMatches: ['Showing {count} drinks that suit your taste.', '按你的口味，先推荐 {count} 杯。', 'Nous vous présentons {count} suggestions qui correspondent à vos goûts.', 'Wir zeigen dir {count} Drinks, die zu deinem Geschmack passen.', 'Te mostramos {count} copas que encajan con tus gustos.', '취향에 맞는 추천 {count}개를 보여 드립니다.', 'お好みに合うおすすめを {count} 件表示しています。', 'Ti mostriamo {count} drink adatti ai tuoi gusti.'],
  makeInstead: ['Switch to Make my own','改为自己调','Passer à Préparer moi-même','Zu Selbst mixen wechseln','Cambiar a Preparar mi copa','직접 만들기로 변경','自分で作るに切り替え','Passa a Preparo io'],
  picked: ['Selected','已选','Sélection','Ausgewählt','Selección','선택','選択済み','Selezione'],
  progressSaved: ['Progress saved on this device','进度已保存在本设备','Progression enregistrée sur cet appareil','Fortschritt auf diesem Gerät gespeichert','Progreso guardado en este dispositivo','이 기기에 진행 상태를 저장했습니다','進捗をこの端末に保存しました','Progressi salvati su questo dispositivo'],
  backToRecipe: ['Back to recipe','回到配方','Retour à la recette','Zurück zum Rezept','Volver a la receta','레시피로 돌아가기','レシピに戻る','Torna alla ricetta'],
  instruction: ['Method','调制方法','Préparation','Zubereitung','Preparación','조제 방법','作り方','Preparazione'],
  strengthNone: ['Alcohol-free drinks','无酒精饮品','Cocktails sans alcool','Alkoholfreie Drinks','Cócteles sin alcohol','무알코올 음료','ノンアルコール','Drink analcolici'],
  strengthLow: ['Light spritzes and aperitifs','清淡的气泡酒与开胃酒','Spritz et apéritifs légers','Leichte Spritz und Aperitifs','Spritz y aperitivos ligeros','가벼운 스프리츠와 아페리티프','軽いスプリッツや食前酒','Spritz e aperitivi leggeri'],
  strengthMedium: ['Balanced sours and long drinks','酒感均衡的酸酒与长饮','Sours et long drinks équilibrés','Ausgewogene Sours und Longdrinks','Sours y tragos largos equilibrados','균형 잡힌 사워와 롱드링크','バランスのよいサワーやロングドリンク','Sour e long drink equilibrati'],
  strengthStrong: ['Spirit-forward short drinks','基酒突出的短饮','Short drinks aux spiritueux','Kurze Drinks mit kräftiger Spirituose','Tragos cortos de destilado marcado','증류주가 돋보이는 쇼트 드링크','蒸留酒が主体のショートドリンク','Short drink in cui spicca il distillato'],
  stockRecorded: ['Recorded in cabinet','酒柜已登记','Inscrit dans le bar','Im Schrank erfasst','Registrado en el mueble bar','술장에 등록됨','キャビネットに登録済み','Registrato nel mobile bar'],
  stockUnknown: ['Quantity unknown','余量未知','Quantité inconnue','Menge unbekannt','Cantidad desconocida','잔량 알 수 없음','残量不明','Quantità sconosciuta'],
  stockMissing: ['Missing from cabinet','酒柜缺少','Absent du bar','Fehlt im Schrank','Falta en el mueble bar','술장에 없음','キャビネットにない','Assente dal mobile bar'],
  stockLow: ['Below required quantity','余量不足','Quantité insuffisante','Menge reicht nicht','Cantidad insuficiente','잔량 부족','残量不足','Quantità insufficiente'],
  readyMaterials: ['{count} / {total} ready','已备好 {count} / {total} 样','{count} / {total} prêts','{count} / {total} vorbereitet','{count} / {total} listos','{count} / {total} 준비됨','{count} / {total} 準備済み','{count} / {total} pronti'],
} as const;

export function flowText(locale: Locale, key: keyof typeof copy, values: Record<string, number> = {}) {
  return copy[key][LOCALES.indexOf(locale)]!.replace(/\{(\w+)\}/g, (token, name: string) =>
    name in values ? String(values[name]) : token);
}
