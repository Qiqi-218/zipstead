# Zipstead 机会调研 · 2026-12-29

**建议先发免费工具验证使用，再决定是否做收费桌面版。** 最值得解决的时刻是用户已经下载 Google 相册导出包，硬盘却装不下完整的第二份。他要知道哪些相册能一起留下，重复内容占多少，少选一个相册究竟能省多少，还要能从新文件找回原来的相册关系。

在这批材料中，有人已经为迁移买盘、买软件。尚未发现有人明确为“按相册试算空间”单独付款。直接替代品少的判断仅适用于下文列出的功能组合。这个结论足以支持一个低成本 MVP，尚不足以支撑收入预测。

## 取样与判定

按北京时间取 2026-11-30 至 2026-12-29 共 30 个自然日，最后一天截至当晚检索。表中 Reddit、GitHub 采用页面显示日期，HN 时间按北京时间换算，X 用帖子时间核对。相对时间和爬取时间不单独用作纳入依据。仅查看公开内容。

- Reddit 用网页索引检索 r/googlephotos、r/enteio、r/ApplePhotos 等，组合 Google Takeout、duplicates、TB、size、albums、paid、bought。直接 JSON 接口返回 403。核对具体贴文及评论日期，剔除搜索引擎混入的旧帖。
- GitHub Issues 检索 `is:issue created:2026-11-30..2026-12-29 "takeout" "photos" in:title,body`，返回 140 条匹配。审阅其中与容量、重复、相册或错误归档直接相关的条目。很多是开发计划、机器人同步或无关命中，不能当作 140 名用户。
- [HN Algolia](https://hn.algolia.com/api/v1/search_by_date?query=google%20takeout&numericFilters=created_at_i%3E%3D1795968000%2Ccreated_at_i%3C1798560000) 以 google takeout、immich takeout、google photos backup、photos duplicate 等查询。首个词组检索时有 34 条匹配，涉及邮件、地图等，按正文筛选。
- X 使用 [Yahoo! JAPAN 实时搜索](https://search.yahoo.co.jp/realtime/search?p=Google%20Takeout) 的公开 X 索引，另检索 [Googleフォト エクスポート](https://search.yahoo.co.jp/realtime/search?p=Google%E3%83%95%E3%82%A9%E3%83%88%20%E3%82%A8%E3%82%AF%E3%82%B9%E3%83%9D%E3%83%BC%E3%83%88) 和 Googleフォト 重複 ダウンロード。能看到文本和原帖链接，未登录 X，样本偏日语，索引内容可能过期。
- 每个表格行表示一个案例或场景。同日、容量、描述高度相同的跨站内容合并。促销、自荐、复述和单纯的赞数不计独立需求。样本是定向检索，不能推算发生率或市场规模。

## 入选证据

|日期|一手材料|观察与强度|
|---|---|---|
|12-04|[HN 家庭相册](https://news.ycombinator.com/item?id=50758105)|用户把家庭照片迁往 Immich，能取回数据但觉得导出结构混乱。支持整理需求，未提空间或付款。|
|12-15|[X 多次下载](https://x.com/mikipond/status/2132861379258564746)|多个批次留下重复照片和大量 JSON，用户已经自行整理。支持重复与目录问题。|
|12-15|[ZimaOS #689](https://github.com/IceWhaleTech/ZimaOS/issues/689)|约 4.7 万份媒体，旧照片显示为解压时的日期。说明原 JSON 仍有价值，单纯删除副本会丢掉上下文。|
|12-17|[X 硬盘购置](https://x.com/hiroyamayu/status/2133339158278193157)|约 2 TB 导出，去重后仅 1 TB 多，用户表示买了比所需更大的盘。最直接的已发生成本。|
|12-17|[HN 重复备份](https://news.ycombinator.com/item?id=50930171)|抱怨发消息造成照片多份备份。相邻问题，不能据此推断 Takeout 用户愿付费。|
|12-19|[HN 首次导入](https://news.ycombinator.com/item?id=50958504)|先用 Takeout 迁入 Immich，再持续备份。支持一次性购买场景，未抱怨容量。|
|12-24|[Reddit 约 110 GB 变 180 GB](https://www.reddit.com/r/googlephotos/comments/1yscaoz/how_to_backup_google_photos_media_without/) 与 [GitHub #6](https://github.com/xob0t/google_photos_web_client/issues/6)|按同一案例计算。担心下载和解压叠加，要保留相册索引，并考虑加买 SSD。原需求还包括少下载，当前工具只能减少下载后的复制。|
|12-24|[X 62 个分卷](https://x.com/tnj/status/2135913515110285412)|用户称只有 400 GB 套餐，收到 62 个约 50 GB 的 ZIP。说明配额难以预测导出量，不能把差额都算成重复。|
|12-25|[Reddit 导入受阻](https://www.reddit.com/r/enteio/comments/1ytg1f8/keep_getting_errors_with_uploading_google_takeout/)|四卷共约 200 GB，Windows 分区已满，换到 Linux 操作。导入报错的根因不明。|
|12-25|[Reddit 日期和编号](https://www.reddit.com/r/ApplePhotos/comments/1yshrcs/what_i_learned_fixing_wrong_photo_dates_from/)|相册重名与 JSON 后缀需要额外处理。支持保留来源，不自动写入日期。|
|12-26 至 27|[Reddit 接近 4 TB](https://www.reddit.com/r/googlephotos/comments/1yuddlw/google_photos_backed_up_size_shock_surprise/)|发帖人看到约 350 GB 配额用量，实际导出接近 4 TB，提到旧 Pixel 免计费。评论有人自述买了 NAS 和两块 10 TB 盘。不能据此声称能节省 3.65 TB。|
|12-27|[immich-go #1546](https://github.com/simulot/immich-go/issues/1546)|用户报告同名照片错配时间和 GPS，部分照片被当作重复跳过。要求按内容核验，保留来源。|
|12-27|[LibrePhotos #3581](https://github.com/LibrePhotos/librephotos/issues/3581)|年末家庭备份场景，报告 160 GB 数据解压时需约 320 GB，明确请求流式导入。属于功能提案，未把举例容量当实测。|

以上 13 行中，容量或临时空间直接相关的为 6 行，分别为 12-17 的硬盘、12-24 的两例、12-25 的分区、12-26 的导出和 12-27 的导入提案。HN 只提供相邻场景。四个平台的证据强度不同。

## 为什么选这个切口

|候选|支持|放弃或保留的理由|
|---|---|---|
|编程助手会话归档|[Reddit 日志留存](https://www.reddit.com/r/ClaudeCode/comments/1yq38ip/claude_code_deletes_session_logs_after_30_days_by/)、[HN 同类产品](https://news.ycombinator.com/item?id=51089691)|有损失，但工具已在密集出现，归档还要妥善处理代码、会话中的秘密。此轮没有找到同样明确的购买证据。|
|Lightroom 云端与本地迁移|[Reddit 存储疑问](https://www.reddit.com/r/Lightroom/comments/1yv5a7j/storage_question_moving_from_lr_cloud_to_classic/)|跨版本目录、同步状态和编辑历史依赖厂商行为。此次缺少可用于回归的真实目录样本。|
|Takeout 日期修复|上表 ZimaOS、immich-go 与 ApplePhotos|已有付费和免费替代，错误自动写入日期代价高。只留原件和索引。|
|Takeout 相册容量规划和选择性导出|上表六个直接场景|无需账号、云端存储、持续接口维护。可用确定性样本测试，第一版能用一个 HTML 完成。风险在大库性能、用户低频和免费替代。|

## 付费证据与竞争边界

窗口内有硬盘支出自述，未核实收据。软件实际购买的支持证据来自**窗口外**。[2026 年 3 月 Immich 社区](https://www.reddit.com/r/immich/comments/1rqdkev/)有数名用户自述付费，也有人推荐免费方案。[Synology 讨论中的 2025 年 11 月评论](https://www.reddit.com/r/synology/comments/k3uv2z)提到 39 美元。[另一名买家](https://www.reddit.com/r/googlephotos/comments/1jt29cy)在 2026 年 4 月反馈仍需大量人工核对。这支持消费者愿为迁移省事付钱，不能充当 Zipstead 的成交记录。

截至检索日，按公开产品页和 README 比较，未购买或安装竞品。未写明的功能均视为未知。

|竞品或替代|已公开的能力或报价|影响|
|---|---|---|
|[Takeout Ledger](https://github.com/cutekillerxk/takeout-ledger)|离线 HTML、ZIP 冲突、分卷与暂存空间计划|最接近的预检替代。离线和估算本身缺少壁垒。|
|[gpfix](https://github.com/DataRohit/google-photos-fixer)|直接读 ZIP、试运行估算、内容去重和相册 CSV|最接近的命令行替代。懂脚本的用户未必需要新工具。|
|[Takeout Studio](https://www.reddit.com/r/googlephotos/comments/1yuv8i0/i_built_a_free_opensource_windows_app_to_manage/)、[Google Photos Organizer](https://github.com/mtvz42/google-photos-organizer)|Windows 免费整理工具和可重复导入的脚本|免费替代会压低价格。|
|[Ente](https://ente.com/help/photos/faq/migration)、[Elysia](https://elysiatools.com/en/tools/google-photos-takeout-migration-checker)|目的地自动去重，或预检分卷与配对|已选好云目的地或只查缺卷时，现有产品可能够用。|
|[Takeout Rescue](https://takeoutrescue.ukilabs.com/)|一次完整导出 9 美元，永久 24 美元，原件只读|功能比 MVP 更广，直接限制可接受价格。|
|[Metadata Fixer](https://metadatafixer.com/pricing)|单设备 39 美元，含去重的组合 59 美元|付费品类成立，报价不代表销量。|
|[PhotoBridge](https://photobridge.io/fix-google-takeout)|2 GB 试用，一次 19 美元，云端处理|也解决本地空间紧张，需要接受上传与传输成本。|

发布前用 GitHub 仓库搜索做反证，范围为全部公开历史。README 同时出现 ["google takeout" "photos" "deduplication"](https://github.com/search?q=%22google+takeout%22+%22photos%22+%22deduplication%22+in%3Areadme&type=repositories) 的有 171 个；换成 ["space estimate"](https://github.com/search?q=%22google+takeout%22+%22photos%22+%22space+estimate%22+in%3Areadme&type=repositories) 有 4 个；换成 ["disk space" "album selection"](https://github.com/search?q=%22google+takeout%22+%22photos%22+%22disk+space%22+%22album+selection%22+in%3Areadme&type=repositories) 有 2 个。后者是 [Synmich](https://github.com/t3ksin/synmich) 和 [Piclib](https://github.com/otuschhoff/piclib)。这是关键词敏感性检查，遗漏同义词和闭源工具，结果也会随时间改变。

本次抽查未见明确同时展示“多 ZIP 离线打开、按共享内容重算单个相册的净增量、给定预算建议取消的相册、按选择导出并反查原路径”的产品。**相对稀疏的是这个交互组合。** 如果已有工具加入同样的表格，它们有能力快速跟进。

## 产品与商业实验

- 首批目标为已下载完整相册 ZIP、需要迁往移动硬盘或 NAS、又不想写脚本的家庭用户。只想减少下载量的人应先在 Google 端调整导出范围。
- 示例中原始媒体 180 GB，按内容合并后 110 GB。去掉 92 GB 的年份目录只能节省 22 GB，其余 70 GB 仍被别的相册引用。输入 95 GB，工具会提示可去掉该目录。示例数字是人为构造。
- 免费保留当前全流程。若大型迁移得到验证，可试售含断点续写、目标盘自动检查和写后回读报告的桌面版，先试 **9 美元一次性买断**。尚无收费、遥测、候补名单或推广。
- 预先设定一个小样本决策规则。找 15 名已有至少 100 GB ZIP 的用户，自愿记录是否完成、是否改变了买盘或选相册决定、是否实际购买。至少 10 人完成且至少 3 人为可交付的增强版付款，才扩大开发。0 人付款就停止收费版；1 至 2 人先排查阻碍。这些是建议门槛，未开展招募。只收汇总值，不收相册、文件名或索引。
- 最大技术风险是大规模 ZIP 目录占内存、内容核验和再次读取耗时、外置盘掉线。商业风险是一次性场景、免费替代和支持成本。未来验证先覆盖 100 GB 以上真实库与断电恢复，再谈更高定价。
