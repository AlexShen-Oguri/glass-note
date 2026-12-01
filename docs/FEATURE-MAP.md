# 功能地图

本地图按用户能完成的事组织：是什么、怎么到达、怎样证明正常。入口和覆盖范围以当前源码为准；“E2E”表示已有浏览器行为断言，“仅单测”表示尚未覆盖完整界面操作。存在测试不等于本次运行通过，实际结果以取证报告和验证回执为准。

取证步骤维护在 [feature-map.evidence.json](feature-map.evidence.json)。截图、控制台记录和测试日志保存在 Git 忽略的 `artifacts/` 中。地图中的功能 ID 用于关联步骤和证据文件；一次入口截图仅证明该次操作到达的状态。

## 索引

| ID | 功能 | 入口 | 自动验证 | 风险 |
| --- | --- | --- | --- | --- |
| home-daily-cover | 当日封面与档案酒款 | `/` | E2E `editorial-pages.spec.ts` | 低 |
| nav-shell | 全站导航、搜索入口与旧链接兼容 | 页眉、手机底栏；`/find` | E2E `editorial-shell.spec.ts`、`core.spec.ts` | 低 |
| discover-search | 搜索酒款、切换视图、排序和分页 | `/discover` | E2E `core.spec.ts`、`editorial-pages.spec.ts` | 低 |
| discover-filter | 按材料、风味、强度、排除项及酒柜筛选 | `/discover` → 筛选 / Filters | E2E `core.spec.ts`、`editorial-pages.spec.ts`、`discovery-taste.spec.ts` | 低 |
| discover-personal | 本地口味精选与探索 | `/discover` → 精选、再探索 | E2E `discovery-taste.spec.ts` | 低 |
| guided-taste | 四步口味选酒与结果揭晓 | `/customize` → 喝一杯 / Have a drink | E2E `core.spec.ts`、`editorial-workflows.spec.ts`、`editorial-pages.spec.ts` | 低 |
| guided-cabinet | 优先使用已有材料选酒 | `/customize` → 自己调 / Mix it myself | 仅单测 `src/domain/guided/pantry-*.test.ts`、`mode.test.ts`；通用引导有 E2E | 低 |
| context-picks | 季节、场景及可选口味记忆 | 酒单 → Occasion & season；引导选酒的情境与口味记忆选项 | 单测 `src/domain/context/context.test.ts`；E2E `taste-learning.spec.ts` 部分 | 低 |
| recipe-detail | 阅读确切版本、材料、步骤与来源 | `/cocktails/:id?version=…` | E2E `core.spec.ts`、`materials.spec.ts`、`drink-strength.spec.ts` | 低 |
| recipe-abv | 参考酒度、饮用分类与本地计算 | 配方 → Alcohol & serving style | E2E `drink-strength.spec.ts` | 低；详情模拟不保存 |
| favorite-save | 收藏或取消确切配方版本 | 配方 → 收藏；`/favorites` | E2E `shopping-entry.spec.ts` 验证收藏、失败重试和移除；收藏存储单测 | 高：持久数据 |
| favorite-lists | 创建、编辑与管理私人酒单 | `/favorites` → My lists | 仅单测 `src/platform/favorite-lists*.test.ts` | 高：持久数据、删除 |
| ingredient-library | 查材料说明、关联酒款和瓶款 | `/ingredients`、`/ingredients/:id` | E2E `materials.spec.ts`；材料领域单测 | 低；拥有操作见 cabinet-inventory |
| cabinet-inventory | 管理拥有材料、品牌与瓶款 | `/pantry` → Inventory；材料库、瓶款库 | E2E `materials.spec.ts`、`material-making.spec.ts` | 高：持久数据 |
| cabinet-drinks | 看可做、待核对和缺料的酒 | `/pantry?tab=drinks` | E2E `materials.spec.ts`、`core.spec.ts`、`material-making.spec.ts` | 高：核对记录会保存 |
| cabinet-planning | 一种或两种材料的补货规划 | `/pantry?tab=planning` | E2E `core.spec.ts`、`personalized-planning.spec.ts` | 低：派生视图 |
| cabinet-taste-planning | 按口味调整补货目标 | 补货规划 → 更合口味 | E2E `personalized-planning.spec.ts` | 低：派生视图 |
| shopping-list | 按确切配方建立、合并和编辑购物单 | 配方 → 加入购物单；`/pantry?tab=shopping` | E2E `shopping-entry.spec.ts`、`shopping.spec.ts` | 高：持久数据 |
| shopping-purchase | 买入材料并同步酒柜 | 购物单 → 买入 / 加入酒柜 | E2E `shopping.spec.ts` | 高：跨类别事务 |
| bottle-library | 搜索瓶款、读来源与登记拥有 | `/bottles` | 仅单测 `src/platform/bottle-ownership.test.ts` 等；关联实际供给有 E2E | 高：拥有状态保存 |
| bottle-comparison | 比较同类瓶款并建立对照实验 | 瓶款库 → 对比 → 选 2–3 瓶 | 仅单测 `src/platform/bottle-comparison.test.ts`、`src/domain/search/bottle-comparison.test.ts` | 高：创建实验 |
| making-session | 保存、继续和调整调制进度 | 配方 → 开始调制；`/make?version=…` 或 `session=…` | E2E `material-making.spec.ts`、`editorial-workflows.spec.ts`、`drink-strength.spec.ts` | 高：持久数据 |
| making-complete | 完成调制、重复一批并记录口味 | 调制 → 完成 → 再做一杯 / 记录口味 | E2E `editorial-workflows.spec.ts`、`material-making.spec.ts`、`drink-strength.spec.ts` | 高：持久数据 |
| stock-quantity | 阅读历史余量及材料数量提示 | 酒柜 → 可做什么；调制材料行 | E2E `material-making.spec.ts`；库存领域单测 | 低：当前界面只读 |
| taste-record | 记录、编辑、删除及撤销口味反馈 | 配方 / 调制 → 记录口味；`/taste` | E2E `taste-learning.spec.ts`、`discovery-taste.spec.ts` | 高：持久数据、删除 |
| private-recipes | 新建、改编及保存带照片的私人配方 | `/my-recipes`；配方 → 更多 → 改编 | E2E `core.spec.ts` 覆盖新建、照片、恢复；改编仅单测 | 高：持久数据、照片 |
| private-recipe-history | 配方修订历史、从旧版编辑与删除 | 私人配方 → 编辑 / 历史 / 删除 | 仅单测 `src/domain/private-recipes/private-recipe-store.test.ts` | 高：持久数据、删除 |
| lab-project | 新建、检索、自动保存及删除实验 | `/lab`；配方或瓶款 → 实验 | 仅单测 `src/platform/lab.test.ts`、`lab-source.test.ts` | 高：持久数据、删除 |
| lab-versions-batches | 配方版本、批次观察及对照结果 | 实验项目 → 版本 / 批次 / 比较 / 结果 | 仅单测，版本与批次保存有覆盖；结果转新版本覆盖有缺口 | 高：持久数据 |
| lab-files | 实验 JSON / Markdown 导出与导入 | `/lab` → 备份 | 仅单测 `src/platform/lab.test.ts`、`desktopLabFiles.test.ts` | 高：文件、导入 |
| topics | 按专题阅读公开赛事与酒吧研究配方 | `/topics` → 筛选 → 专题 | E2E `competition-topics.spec.ts`、`core.spec.ts` | 低；存酒单见 favorite-lists |
| order-card | 展示、复制和分享点单卡 | 配方 → 点单卡；`/order?version=…` | 单测 `src/domain/order/order.test.ts`；E2E `drink-strength.spec.ts` 部分 | 高：向外发送 |
| backup-restore | 全量备份、预览及选择性恢复 | `/backup` | E2E `core.spec.ts`、`shopping.spec.ts`、`taste-learning.spec.ts`、`personalized-planning.spec.ts` | 高：导出、覆盖数据 |
| preferences-help | 语言、单位、动效偏好与帮助 | `/my`；页眉偏好；`/help` | 设置单测及 E2E `editorial-shell.spec.ts`、`drink-strength.spec.ts`；帮助仅入口检查 | 高：偏好保存；帮助阅读低 |

## 发现、选酒与配方

### home-daily-cover

- **路径**：首页阅读 Tonight’s Glass 和 From the archive → 打开配方 → 返回。
- **证明**：封面按本地日历日期一致；三杯档案不同于封面且链接保留确切版本；换语言、调整宽度和从档案返回保留当前选择；午夜后已打开页面更新封面。
- **相关代码**：`src/features/welcome/`、`src/features/discovery/useDailyCover.ts`、`src/domain/discovery/daily-cover.ts`。

### nav-shell

- **路径**：使用桌面页眉或手机底栏进入首页、酒柜、专业和我的；搜索按钮进入酒单；打开旧 `/find` 链接。
- **证明**：目的路由及活动导航正确，搜索入口可输入；旧链接转到酒单；本地字体和图标可加载；导航不遮挡页面主操作。
- **相关代码**：`src/app/`、`src/features/navigation/`、`src/features/motion/`。共享导航与动效变化影响本地图全部页面。

### discover-search

- **路径**：酒单输入酒名、材料或别名 → 网格 / 索引 → 排序 → 加载更多 → 配方；也可由 Classics、Competitions、Bar recipes 与 Collections 合集入口缩小范围。
- **证明**：匹配计数和结果一致；每个链接保留匹配的来源版本；无结果有明确状态；新酒单保持相关性排序，主动按名排序才改变；切视图不改变同一匹配集；类别与合集可进入对应结果，清除条件后恢复酒库。
- **相关代码**：`src/features/discovery/`、`src/domain/search/`、`src/domain/discovery/`。

### discover-filter

- **路径**：Filters → 选择风味、口感、强度、基酒、排除项或酒柜可做 → Find my glass → 清除筛选。
- **证明**：一杯酒的同一来源版本满足所有条件；柜内筛选使用真实拥有材料；Space / Enter 可切选项；关闭筛选恢复入口焦点，移除最后条件后焦点仍可操作；桌面当前控件保持在视口内。
- **相关代码**：`src/features/discovery/`、`src/domain/search/`、`src/domain/discovery/available-results.ts`。

### discover-personal

- **前置**：已有明确喜恶或风味反馈；另用空白个人配置验证冷启动。
- **路径**：打开随便逛逛 → 查看六杯精选与一杯探索 → 展开推荐理由 → 配方 → 返回 → 再探索。
- **证明**：理由默认收起；有足够候选时为 **6＋1**，候选不足如实显示实际数量；再次探索只更换探索位；详情返回、刷新及分页保持本批选择；硬筛选优先；冷启动不声称已了解口味；读写失败保留已保存模型和可浏览酒单。
- **自动验证**：`discovery-taste.spec.ts`；`src/domain/taste/recommendations.test.ts`、`src/platform/discoverySession.test.ts`。
- **相关代码**：`src/features/discovery/PersonalDiscovery.tsx`、`src/domain/taste/`、`src/platform/discoverySession.ts`。

### guided-taste

- **路径**：首页 → 喝一杯 → 四步选择口味 → 揭晓结果 → 配方；返回修改答案并再次提交。
- **证明**：答题时的匹配数与首杯预览使用实际排序；提交不串来源版本；揭晓结束后结果可操作；跳过、暂停动效、减少动态效果和窗口变化可安全落到结果，临时展示层被清理。
- **相关代码**：`src/features/guided/`、`src/domain/guided/`、`src/features/motion/`。转场具体证据使用 `core.spec.ts` 的当前断言及取证帧，静态结果截图不证明动画时序。

### guided-cabinet

- **前置**：在酒柜登记至少一种材料；另验证空酒柜和读取失败。
- **路径**：想喝什么 → 自己调 → 选择口味 → 结果。
- **证明**：可做、少量缺料及需核对的来源按实际酒柜排序；无材料时显示添加入口；读取失败显示重试，不将未读状态当空酒柜；不写库存。
- **相关代码**：`src/features/guided/GuidedScreen.tsx`、`src/domain/guided/pantry-ranking.ts`、`src/domain/guided/mode.ts`。
- **覆盖边界**：领域排序已有单测；完整“自己调”界面链路需单独取证，通用引导 E2E 不等于已覆盖该分支。

### context-picks

- **路径**：酒单 → Occasion & season，或引导中的情境选项 → 选择季节 / 场景；引导中按需开启口味记忆；展开依据。
- **证明**：情境依据、缺失证据及显式偏好可区分；口味记忆默认关闭；开启仅调整合法候选的顺序，不绕过硬筛选；单纯浏览或笔记不产生偏好。
- **相关代码**：`src/features/context/`、`src/domain/context/`、`src/features/guided/`。

### recipe-detail

- **路径**：任意酒卡 → 配方 → 切来源版本 → 材料、步骤、准备配方与来源链接。
- **证明**：酒名、剂量、步骤和来源属于同一版本；原文 / 翻译及编辑推断有标识；普通盐水的浓度保留在具体配方；返回调制或点单卡后图片仍在原滚动位置；无效链接有可返回状态。
- **相关代码**：`src/features/recipe/`、`src/content/`、`src/domain/recipe-version.ts`。

### recipe-abv

- **路径**：配方 → Alcohol & serving style → Calculation & assumptions → 输入本批体积 / 酒度 / 融冰水。
- **证明**：例如 60 ml × 40% 加 30 ml 零酒度材料，融冰前为 26.7%，再加 30 ml 水为 20%；空值保持未知；未知实选瓶不借用其他瓶度数；默认融冰前，短 / 长饮分类独立；切来源重置详情模拟。调制内保存的参数见 making-session。
- **相关代码**：`src/features/making/RecipeAbv.tsx`、`src/domain/making/drink-strength.ts`、`src/content/drink-strength.ts`。

## 收藏、酒柜与购物

### favorite-save

- **路径**：确切配方版本 → 收藏 → `/favorites` → 刷新 → 取消收藏。
- **证明**：保存的是来源版本，重新加载仍在；同酒不同版本可分别保留；旧未知 ID 不被静默删除；写失败显示重试而不宣称已保存。
- **相关代码**：`src/features/favorites/FavoriteButton.tsx`、`src/domain/favorites.ts`、`src/platform/FavoritesProvider.tsx`。
- **自动验证**：`shopping-entry.spec.ts` 验证八语言下收藏、写失败重试和移除；`src/platform/favorites.test.ts` 验证持久化协议。收藏页刷新后的阅读由对应取证流程核对。

### favorite-lists

- **前置**：选择一个确切来源版本；同时验证空清单。
- **路径**：My lists → New list → 从酒单或配方添加 → 管理清单 → 改名 / 移除条目 / 删除清单。
- **证明**：清单存确切配方快照与添加顺序；重复添加不重复；同酒不同版本可共存；刷新后内容相同；失败重试复用原意图，旧来源仍可读；删除只作用于确认的清单。
- **相关代码**：`src/features/favorites/`、`src/domain/favorites.ts`、`src/platform/FavoritesProvider.tsx`。
- **自动验证**：`src/platform/favorite-lists.test.ts`、`favorite-lists-recovery.test.ts`；尚无完整管理界面 E2E。

### ingredient-library

- **路径**：专业 → 材料库 → 分类 / 搜索 → 材料详情 → 关联配方或瓶款。
- **证明**：纯基酒风格归入审阅后的共同入口，果味、浸泡或预制材料保持必要区别；普通盐水一个入口；用途、原名、别名及来源状态可读；关联酒款链接到实际来源。
- **相关代码**：`src/features/ingredients/`、`src/domain/ingredients/`。添加拥有状态见下一项。

### cabinet-inventory

- **路径**：酒柜 → 添加材料 → 搜索并添加 → 刷新 → 展开材料 → 移除；瓶款拥有状态也可从瓶款库管理。
- **证明**：材料合并为规范入口但稳定旧 ID 保留；普通威士忌可满足通用威士忌需求，果味金酒不凭大类通用；移除手工材料不会抹去实际拥有瓶款；未知旧材料仍可见；读取失败不显示假空列表。
- **自动验证**：`materials.spec.ts`、`material-making.spec.ts`；`src/platform/pantryStore.test.ts`、`bottle-ownership.test.ts`。
- **相关代码**：`src/features/making/PantryInventory.tsx`、`src/features/ingredients/LibraryScreen.tsx`、`src/platform/PantryProvider.tsx`、`src/platform/BottleProvider.tsx`。

### cabinet-drinks

- **前置**：登记威士忌与苏打水等合成酒柜材料。
- **路径**：酒柜 → 可做什么 → 可做 / 待核对 / 缺材料 → 调制前核对 → 配方或开始调制。
- **证明**：两杯 highball 可由通用威士忌解锁；必需、可选、品牌和准备核对分开显示；份数变化同步用量；工具 / 准备核对保存到对应快照；旧供给的数量不被错误分配给新瓶。
- **相关代码**：`src/features/making/PantryDecisionScreen.tsx`、`src/domain/making/presence-decisions.ts`、`src/domain/ingredients/presence.ts`。

### cabinet-planning

- **路径**：酒柜 → 补货规划 → 选择补一种 / 两种 → 搜索、分页 → 展开解锁酒款 → 来源配方或购物单。
- **证明**：每种建议材料都是实际解锁来源所需；已能做的酒不计新增；同酒多个版本只计一杯；双材料联合收益与单买区分；品牌、预制品与可选材料保留各自核对；查看规划不改酒柜。
- **相关代码**：`src/features/making/PantryRestockPlanner.tsx`、`src/domain/making/presence-decisions.ts`。`src/domain/making/restock-planning-oracle.test.ts` 用小规模穷举核对收益。

### cabinet-taste-planning

- **路径**：补货规划 → 解锁更多 / 更合口味 → 展开解锁详情。
- **证明**：默认按数量；口味目标使用已保存证据稳定排序，理由收在详情内；冷启动或读取失败回退数量并说明；材料、瓶款、反馈及备份恢复后缓存失效；搜索和翻页不重拟合偏好。
- **相关代码**：`src/features/making/PantryRestockPlanner.tsx`、`src/domain/making/personalized-planning.ts`、`src/domain/taste/`。

### shopping-list

- **路径**：配方 → 加入购物单 → 购物单；也可在购物单按图选择配方 → 修改所需材料 / 移除目标。
- **证明**：所选来源和配方快照冻结；只列必需缺料，OR 替代只购买一项；共用材料合并且保留贡献配方；缩略图加载；重复点击不建重复目标；刷新不重新推导已存购物单；保存失败可重试原意图。
- **自动验证**：`shopping-entry.spec.ts`、`shopping.spec.ts`；`src/domain/shopping/shopping.test.ts`、`src/platform/shoppingStore.test.ts`。
- **相关代码**：`src/features/recipe/RecipeShoppingAction.tsx`、`src/features/making/ShoppingList.tsx`、`src/domain/shopping/`、`src/platform/ShoppingProvider.tsx`。

### shopping-purchase

- **前置**：购物单中有可买材料，酒柜尚未拥有。
- **路径**：确认买入 → 返回购物单与酒柜 → 刷新；另以自动测试注入中断与失败。
- **证明**：已买标记与酒柜拥有状态同时持久保存；准备阶段中断回滚两类数据，已提交中断保留两类；重试不重复；已买后人为移除酒柜材料不会被旧确认悄悄加回；退休材料仍可读而不提供无效添加。
- **相关代码**：`src/platform/shoppingPurchase.ts`、`src/platform/personalStorage.ts`、`src/features/making/ShoppingList.tsx`。

## 瓶款、调制与口味记录

### bottle-library

- **路径**：专业 → Bottle library → 搜索 / 分类 → 详情 → 拥有 / 移除拥有 → 只看拥有 → 刷新。
- **证明**：原名与译名区分；ABV、市场和来源对应具体瓶款；未知酒度显示未知；拥有状态可恢复并影响酒柜与调制供给；材料和品牌筛选不串瓶款。
- **相关代码**：`src/features/workspace/BottleScreen.tsx`、`src/domain/bottles/`、`src/platform/BottleProvider.tsx`。
- **覆盖边界**：拥有和名称规则有单测；现有 E2E 对供给有验证，瓶款库完整浏览 / 拥有界面仍需专项流程。

### bottle-comparison

- **路径**：瓶款库 → 对比 → 选择同类 2–3 瓶 → 打开对比 → 空白实验或选配方并指定替换行 → 创建项目。
- **证明**：拒绝跨类、重复及超数量选择；对比表保留瓶款来源；替换保留其他配料与来源；不兼容替换需明确确认；每瓶建立独立版本，保存失败重试不重复建项目。
- **自动验证**：`src/platform/bottle-comparison.test.ts`、`src/domain/search/bottle-comparison.test.ts`；完整界面尚无 E2E。
- **相关代码**：`src/features/workspace/comparison/`、`src/domain/lab/bottleComparison.ts`、`src/platform/LabProvider.tsx`。

### making-session

- **前置**：选择确切来源，等待材料、瓶款和调制记录加载完成。
- **路径**：开始调制 → 选择实际供给 / 份数 → 勾材料 → 下一步 → 保存计算假设 → 刷新并继续。
- **证明**：来源、原始剂量及允许材料冻结；实际供给只从合法选项选择；步骤、勾选、份数、逐行体积和融冰水刷新后保持；旧版本或已移除来源仍从保存快照继续；读取失败阻止提前冻结空供给，保存失败保留重试意图。
- **相关代码**：`src/features/making/MakingScreen.tsx`、`src/features/making/RecipeAbv.tsx`、`src/domain/making/`、`src/platform/MakingProvider.tsx`。

### making-complete

- **路径**：调制 → 完成 → 返回配方 / 记录口味 / 再做一杯。
- **证明**：保存中的完成控制唯一；确认保存后才展示完成；已完成批次只读；口味记录引用该批确切快照；再做保留历史材料规则和来源信息；当前完成操作记录状态，不自动扣减余量。
- **相关代码**：`src/features/making/MakingScreen.tsx`、`src/domain/making/`、`src/platform/makingStore.ts`。

### stock-quantity

- **前置**：已有历史数量记录，可由受支持的备份恢复或合成测试数据提供。
- **路径**：酒柜 → 可做什么查看余量；调制材料行查看数量状态。
- **证明**：历史余量只归给对应实际瓶款；移除旧瓶不会把数量移给其他瓶；歧义或未量取的供给显示未知；读取历史会话不改写保存规则。
- **当前边界**：当前界面提供数量读取与提示。数量编辑和库存扣减虽有保留的领域能力，现有页面没有对应用户入口；不将它们列为已交付的可操作功能。
- **相关代码**：`src/features/making/PantryDecisionScreen.tsx`、`MakingScreen.tsx`、`src/domain/making/`。验证见 `material-making.spec.ts` 及 `src/domain/making/material-making.test.ts`。

### taste-record

- **路径**：配方 / 完成的调制 / 收藏快照 → 记录口味 → 保存 → `/taste` → 编辑 / 删除 / 清空 / 撤销。
- **证明**：明确整杯喜恶及风味反馈形成信号；喝过、做过和私人笔记本身不形成喜好；同一冻结快照按最新证据计算；描述性口味档案链接真实证据；编辑、删除、撤销和恢复后重算；写失败保留已保存模型，不冒充成功。
- **相关代码**：`src/features/taste/`、`src/domain/taste/`、`src/platform/TasteProvider.tsx`、`src/platform/tasteStore.ts`。

## 私人配方与实验

### private-recipes

- **路径**：我的 → 私人配方 → 新原创；或公开配方 → 更多 → 改编，实验版本 → 保存私人配方 → 编辑材料、步骤和照片 → 保存 → 刷新。
- **证明**：保存后可再次打开相同标题、材料、步骤和本地照片；改编保留确切原来源副本；照片压缩为受限本地 JPEG；备份恢复后图像仍可解码；保存失败不丢草稿、不宣称已保存。
- **自动验证**：`core.spec.ts` 验证原创、选图、下载备份与新配置恢复；`src/domain/private-recipes/` 单测验证改编与数据限制。
- **相关代码**：`src/features/private-recipes/`、`src/domain/private-recipes/`、`src/platform/PrivateRecipesProvider.tsx`。

### private-recipe-history

- **路径**：打开私人配方 → 编辑保存 → 查看历史 → 从旧版本编辑 → 保存；删除 → 确认。
- **证明**：每次保存追加修订而非覆盖历史；旧版衍生记录正确父修订；刷新后活动修订正确；删除仅确认目标，失败可重试且不重复追加修订。
- **自动验证**：`src/domain/private-recipes/private-recipe-store.test.ts`；完整历史及删除界面尚无 E2E。
- **相关代码**：`src/features/private-recipes/PrivateRecipesScreen.tsx`、`src/domain/private-recipes/`。

### lab-project

- **路径**：专业 → 实验室 → 新建；或配方 / 瓶款 → 实验 → 编辑项目名称与目标 → 返回列表 / 刷新 → 删除确认。
- **证明**：自动保存完整项目；配方复制保留剂量、份数与准备配方元数据；搜索按名称和目标找到项目；删除移除该项目版本和批次；失败提示并能重试，慢加载不能覆盖尚未读取的本地记录。
- **相关代码**：`src/features/workspace/LabScreen.tsx`、`src/features/workspace/RecipeLabAction.tsx`、`src/platform/LabProvider.tsx`、`src/domain/lab/`。
- **自动验证**：`src/platform/lab.test.ts`、`lab-source.test.ts`；没有完整项目管理界面 E2E。

### lab-versions-batches

- **路径**：实验项目 → 版本 → 编辑配方 / 复制版本 → 新建批次 → 记录温度、时间、操作及观察 → 版本比较 / 结果比较 → 选择起点并创建新版本。
- **证明**：版本相互独立；批次保留创建时配方快照，后续改版本不改旧批；2–3 份对比对齐材料并显示差异；观察为空不自动推断优劣；从批次建新版本保留批次来源，失败重试只保留一份待保存版本。
- **自动验证**：`src/platform/lab.test.ts`、`lab-measure.test.ts`、`src/domain/search/lab-comparison.test.ts` 覆盖部分保存与对齐；批次结果转新版本没有专项 E2E，需单列缺口。
- **相关代码**：`src/features/workspace/lab/`、`src/domain/lab/batchComparison.ts`、`src/platform/LabProvider.tsx`。

### lab-files

- **路径**：实验室 → 备份 → 导出 JSON / Markdown；导入文件或粘贴 JSON → 预览 → 合并。
- **证明**：导出包含全部版本和批次；合法 JSON 可往返；导入先预览，ID 冲突正确重映射；无效、超限或危险字段被拒绝，既有项目保持；文件取消不显示成功。
- **自动验证**：`src/platform/lab.test.ts`、`desktopLabFiles.test.ts`；真实浏览器下载 / 选文件导入及桌面文件对话框尚需单独验收。
- **相关代码**：`src/features/workspace/LabScreen.tsx`、`src/domain/lab/`、`src/platform/labFiles.ts`、`src/platform/desktopLabFiles.ts`。

## 研究、点单与个人数据

### topics

- **路径**：专业 → 专题研究 → 类型 / 国家筛选 → 专题 → 搜索作品 → 原文 / 翻译 / 来源；目录型专题可选配方对比或存酒单。
- **证明**：国际赛事有多份公开完整配方，作者、年份和剂量可核对；跨年选集显示实际年份范围；准备配方与成品分开；无完整剂量的名字记录不充当可调配方；缺口与编辑说明保留；对比链接维持确切版本。
- **相关代码**：`src/features/workspace/TopicsScreen.tsx`、`src/features/workspace/research/`、`src/content/`。研究事实由内容测试验证，保存清单另见 favorite-lists。

### order-card

- **路径**：配方 → 点单卡 → 当前语言 / 原文 → 按需选择瓶款或写修改请求 → 展示 / 复制 / 分享。
- **证明**：卡片使用确切来源版本；原文缺失有诚实说明；兼容瓶款及明确修改可见；分享文本只带显式点单请求，不携私人口味笔记；剪贴板或系统分享失败、取消分别反馈。
- **自动验证**：`src/domain/order/order.test.ts` 验证卡片和文本；`drink-strength.spec.ts` 验证部分本地化和选瓶。真实剪贴板、系统分享及接收端尚未由该 E2E 证明。
- **相关代码**：`src/features/order/`、`src/domain/order/`、`src/platform/orderShare.ts`。

### backup-restore

- **前置**：合成个人记录包含私人照片、收藏、酒单、酒柜、瓶款、实验、调制、口味和购物；另备旧版本文件和空白配置。
- **路径**：我的 → 备份 → 导出全部 → 下载；在空白配置恢复文件 → 预览 → 选择分类 → 合并 / 替换 → 刷新核对。
- **证明**：实际下载的 schema 3 可解析；新配置恢复相同记录与可解码照片；旧备份未带的新分类不能被替换清空；合并结果先通过正常解析器和容量限制；中断恢复保留 before-image 并按事务状态回滚或提交；过期窗口不能覆盖更新后的数据。
- **自动验证**：`core.spec.ts`、`shopping.spec.ts`、`taste-learning.spec.ts`、`personalized-planning.spec.ts`；`src/domain/backup/`、`src/platform/backupAdapter.test.ts`、`personalStorage*.test.ts`。
- **相关代码**：`src/features/backup/`、`src/domain/backup/`、`src/platform/backupAdapter.ts`、`src/platform/personalStorage.ts`、`src/platform/RecoveryProvider.tsx`。
- **边界**：备份未加密。数据属于浏览器来源；迁移域名或端口后需在旧来源导出、在新来源恢复。截图中的“下载开始”不等于文件内容及恢复成功。

### preferences-help

- **路径**：我的 → 语言、ml / fl oz、Playing / Paused；或页眉偏好 → 刷新；我的 → 帮助 → 展开问题。
- **证明**：八语言文本可用，合法已存语言优先；单位改变显示而非原始数量；暂停和系统减少动态效果安全结束过渡；刷新后偏好保持，保存失败有提示；帮助解释本地保存、隐私和备份边界。
- **相关代码**：`src/features/navigation/NavigationPreferences.tsx`、`HomeScreens.tsx`、`src/features/help/`、`src/platform/AppProvider.tsx`、`src/platform/preferences.ts`、`src/features/motion/`。

## 取证与验证

先按本次变更关联上方“相关代码”确定受影响功能。共享导航、主题、存储或恢复变化需扩大范围。测试使用隔离配置与合成数据，不操作日常个人数据。

```sh
# 在项目根目录运行；先启动项目预览服务。
npm run preview -- --port=4187

# FEATURE_MAP_SKILL_DIR 指向本机已安装的 feature-map 技能目录。
# 去掉 --only 可执行步骤文件中的全部场景。
node "$FEATURE_MAP_SKILL_DIR/scripts/capture.mjs" \
  --base http://127.0.0.1:4187 \
  --spec docs/feature-map.evidence.json \
  --only discover-filter,recipe-detail \
  --out artifacts/evidence/current
```

1. 按项目开发约定运行受影响的测试，合并 / 发布前执行 `npm run validate` 门禁。不要把单测通过写成完整 UI 通过。
2. 取证脚本在桌面 1440×900 和手机宽度 390×844 操作、截图，记录页面异常、控制台错误与横向溢出。步骤文件仅涵盖其中显式配置的操作；未配置流程仍须标出。
3. 打开实际截图检查内容、截断和错误状态，再读取 `report.md` / `report.json`。以功能 ID 关联截图、执行命令和测试结果；未经查看的截图不作视觉通过声明。
4. 交付写明每项功能的实际验证、证据与问题，并保留“没验证到的”一行。证据放忽略目录，不将照片、备份或截图提交到源码库。

## 覆盖缺口与平台边界

当前高风险功能均有部分领域、存储或浏览器自动验证；以下完整用户路径仍缺专项 E2E。新增测试前先确认范围，不以地图建立为由批量加入测试。

| 优先补齐的路径 | 该验证应证明什么 |
| --- | --- |
| favorite-lists：创建、加酒、改名、移除及删除 | 确切来源快照和顺序刷新后保持；写失败重试不重复；删除只作用于确认目标 |
| bottle-comparison：选瓶到创建实验 | 2–3 瓶及同类约束、确切替换行、显式不兼容确认；失败重试不重复建项目 |
| private-recipe-history：修订与删除 | 从旧版编辑追加修订并保留父关系；错误重试与删除确认不串目标 |
| lab-project / lab-versions-batches / lab-files | 自动保存可恢复、批次冻结、结果转新版本及文件导入预览合并；失败时不报告成功 |
| order-card：复制与系统分享 | 实际导出文本只含明确请求；可区分成功、取消和失败；不泄露私人笔记 |

- **仅入口或局部验证**：帮助内容、完整“自己调”分支、瓶款库拥有操作，以及地图中明确标“部分”的路径需要对应操作证据。通用无报错页面截图不能填满这些行为缺口。
- **手机边界**：手机宽度的 Chromium 证明响应式布局；真实手机浏览器的存储、Web Locks、选图和备份文件操作需要真机验收。
- **桌面边界**：Web E2E 不证明 Windows / macOS 文件对话框、安装及升级保留业务数据。按 [桌面验收](DESKTOP-ACCEPTANCE.md) 单独记录实际系统与架构。
- **托管边界**：GitHub Pages 的线上直链、资源前缀、刷新及 404 按 [托管说明](HOSTING.md) 验证。更换来源不会自动迁移个人数据。
- **产品边界**：没有账号、云同步、支付或自动桌面更新；当前数量界面只读，未提供可操作的余量编辑或自动扣库流程。
