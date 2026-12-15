# 六脉城市研究院

在仓库根目录运行 `python -m http.server --bind 127.0.0.1`，访问 /research/。部署沿用主站静态文件。浏览器进度仅供个人使用，清理站点数据会删除进度。

## 目录数据字典

catalog.json 为 UTF-8 JSON。version 为目录语义版本，revision 为核对母本时的 Git 提交 SHA。空值 null 表示未知，不作零值处理。

- references 数组每项以稳定字符串 id 为主键。title、type、topic 为题名、文献类型和主题。author 为署名或发布机关，year 为整数出版或印发年，均允许空值。法规施行年不能代替公布年。section 为 liuMai.html 的章节锚点。
- status 取「已核母本」或「待核原件」。前者仅表示直接阅读仓库原文，后者只确认母本提及该资料。点击题名均回到母本。
- datasets 每项含唯一 id、title、source（引用 references.id）、section、locator（图号或段落）、period（统计期字符串或 null）、definition（边界与限制）、unit（单位）。rows 按互斥的 level 分类，count 为非负整数。只录完整分组，分母为合计且须大于零。
- 实验室 L 与 A 单位均为米，L 正且 0 ≤ A ≤ L。结果为百分数，保留两位小数，不入库。

## 核验与归档

1. 新书目先按题名与版本查重，在母本定位，未见原件保留待核。外部原件须在 PR 附权威链接、页码、版本、访问日期和核对人，扩展状态与测试后再发布核验结果。
2. 图表逐项对照母本。首版图 1 核对 2 + 7 + 45 = 54 区。年份或口径冲突须说明，不外推为现状。第二位审核者复算并检查引文，存在争议的数值暂缓发布。
3. 更新另开分支，修改目录和相应页面。修订、增补、结构不兼容分别递增补丁、次、主版本。根目录执行 `python research/test.py`（Python Playwright 与 /usr/bin/chromium），PR 记录变更原因和核验范围。
4. 合并后以 Git 中包含该版本的提交归档。使用 `git log -- research/catalog.json` 查版本，`git show <提交>:research/catalog.json` 取回历史目录。修正用新提交，保留旧版。

### 1.0.0

首次编目母本及四条引文线索，收录母本图 1 分级计数。
