# 六脉城市研究院

在仓库根目录运行 `python -m http.server --bind 127.0.0.1`，访问 /research/。部署沿用主站静态文件。浏览器进度仅供个人使用，清理站点数据会删除进度。

## 目录数据字典

catalog.json 为 UTF-8 JSON。version 为目录语义版本，revision 为核对母本时的 Git 提交 SHA。空值 null 表示未知，不作零值处理。

- references 数组每项以稳定字符串 id 为主键。title、type、topic 为题名、文献类型和主题。author 为署名或发布机关，year 为整数出版或印发年，均允许空值。法规施行年不能代替公布年。section 为 liuMai.html 的章节锚点。
- 母本相关的 status 取「已核母本」或「待核原件」。前者仅表示直接阅读仓库原文，后者只确认母本提及该资料。点击题名均回到母本。
- datasets 每项含唯一 id、title、source（引用 references.id）、section、locator（图号或段落）、period（统计期字符串或 null）、definition（边界与限制）、unit（单位）。rows 按互斥的 level 分类，count 为非负整数。只录完整分组，分母为合计且须大于零。
- 实验室 L 与 A 单位均为米，L 正且 0 ≤ A ≤ L。结果为百分数，保留两位小数，不入库。

## 核验与归档

1. 新书目先按题名与版本查重，在母本定位，未见原件保留待核。外部原件须在 PR 附权威链接、页码、版本、访问日期和核对人，增补测试后再发布核验结果。
2. 图表逐项对照母本。首版图 1 核对 2 + 7 + 45 = 54 区。年份或口径冲突须说明，不外推为现状。第二位审核者复算并检查引文，存在争议的数值暂缓发布。
3. 更新另开分支，修改目录和相应页面。修订、增补、结构不兼容分别递增补丁、次、主版本。根目录执行 `python research/test.py`（Python Playwright 与 /usr/bin/chromium），PR 记录变更原因和核验范围。
4. 合并后以 Git 中包含该版本的提交归档。使用 `git log -- research/catalog.json` 查版本，`git show <提交>:research/catalog.json` 取回历史目录。修正用新提交，保留旧版。

### 1.0.0

首次编目母本及四条引文线索，收录母本图 1 分级计数。

### 2.0.0

新增 7 条外部记录、海珠区经济普查图和独立工作台。仅发布公开来源、计算方法及研究问题。稿件保存在站外，工作台不联网提交用户输入。

- 外部记录使用 url、locator、checked（核对日 YYYY-MM-DD）、note（解读与限制）。「已核原文」指已查阅原始发布页面相应段落，「已核摘要」仅涉及期刊摘要和题录。统计解读、报道与期刊论文分开标注，不能据状态推断研究结论已获证实。F26 同时查阅了[期刊首页](https://www.rddl.com.cn/CN/1001-5221/home.shtml)所列 2026 年第 11 期中文摘要，引用以固定 DOI 页为准。
- haizhu.source 引用 H23，[海珠区统计局第五次全国经济普查公报解读](https://www.haizhu.gov.cn/zwgk/sjfb/tjgb/content/post_10349312.html)第一、二节。area 为行政区，period 为观察期，sector 为产业范围，合计与分项互斥展示。units 为 2023 年末法人单位数（万个），workers 为对应从业人员（万人），unitGrowth 和 workerGrowth 为与 2018 年末相比的增幅（百分数，28.1 代表 28.1%）。平均人数变化百分数为 100 × (workerGrowth − unitGrowth) / (100 + unitGrowth)。数据按发布精度估算，图表以 ±40% 为刻度边界。新增数据超过刻度时须同步调整图表。
- chapters.json 的 id 为稳定章节号，part 为篇名，title 为章名，question 为拟研究问题。目录不代表成稿。不得复用已存 ID。
- desk.html 在 localStorage 的 liumai.desk.v2 保存 schema=2 的 versions 列表。id 为 paper-0 至 paper-5、章节号或 ref- 加来源编号。time 为 ISO 时间，state 为 0 至 3 的个人阶段，note 为笔记。进度按每项最后保存的版本统计。旧专题勾选独立保留。导入会替换工作台记录，先导出备份。不同设备之间无自动同步，同源脚本可读取浏览器存储。未发表全文和个人信息请离线管理。
- 定期查新产生的材料应经人工复核后另提 PR。网页不自动写库、发稿或投递。

### 2.1.0 · 第一脉名称修订

2026-12-15　经王德文确认，现行名称为山脉、水脉、村脉、文脉、商脉、精脉。六脉理论中的“山脉”指影响城市选址、建设与空间演变的地质地貌和地形结构，涵盖山地、丘陵、台地、平原、盆地及地下地质结构。此为理论专用义。母本、历史图件及直接引语保留原貌。目录的 topic 是研究院主题标签，aliases 是可选的旧称检索词数组，均不改变来源的原题名。C04 保留章节编号，既有笔记继续关联原编号。
