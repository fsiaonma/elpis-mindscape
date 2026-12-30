# 青少年求助版 · 验收记录

## 功能验证

- Node.js 22.22.0。构建、29 项测试和独立业务验收通过。七项 Elpis 能力引用均可验证。
- Chrome 桌面 1440 × 900 和手机仿真 390 × 844 走通四步问答、跳过、直接找机构、准备开场白、城市选择、未覆盖地区、欺凌保护、危险分流和清空刷新。仅用合成内容。上述本地操作不产生 POST 或跨域请求，localStorage 与 sessionStorage 保持为空。
- 已验证 guide Agent 和 find-guide Skill 的真实执行。临时模型替身验证取消不发送、非法段落被拒、重试后仅显示原有证据，以及请求中没有输入的搜索词。默认采用真实本机推理，云端推理未通过，未实际预约或拨号。未验证真机表现、临床效果和真实接诊能力。

| 设备 | 首页 | 问答 | 支持建议 | 机构 |
|---|---|---|---|---|
| 桌面 | [首页](screenshots/desktop-home.png) | [问答](screenshots/desktop-question.png) | [建议](screenshots/desktop-result.png) | [机构](screenshots/desktop-places.png) |
| 手机 | [首页](screenshots/mobile-home.png) | [问答](screenshots/mobile-question.png) | [建议](screenshots/mobile-result.png) | [机构](screenshots/mobile-places.png) |

## 来源与边界

持续时间、困扰和生活影响参考 [NIMH 儿童心理健康资料](https://www.nimh.nih.gov/health/publications/children-and-mental-health)。可信成人与欺凌支持参考 [UNICEF 指引](https://www.unicef.org/stories/how-to-stop-cyberbullying)。即时安全文案参考 [WHO 问答](https://www.who.int/news-room/questions-and-answers/item/suicide) 和 [济南市应急管理局求救电话说明](https://jnsafety.jinan.gov.cn/col34045/art/2024/art_34045_2923473.html)。应用中的问题、分流条件和开场白为产品设计，未获上述机构的临床验证。

目录使用 [北京安定医院](https://bjad.com.cn/Html/Departments/Main/Detail_3.html)、上海市精神卫生中心的[儿少科](https://www.smhc.org.cn/lczl/tsks/esk.htm)和[心理咨询门诊](https://www.smhc.org.cn/lczl/tsks/xlzxmz.htm)、[广州市政府](https://www.gz.gov.cn/zwfw/zxfw/ggfw/content/post_11063323.html)、[广州市教育局](https://jyj.gz.gov.cn/gk/zfxxgkml/qt/rddbjyhzxta/content/post_10966205.html)、[深圳市康宁医院](https://www.szknyy.com/gz/ylfw/ksdh/lhfy/zdzk/esjsk/ksjj/content/post_976652.html)和[深圳市政府](https://www.sz.gov.cn/cn/xxgk/zfxxgj/gqdt/content/post_11955620.html)的公开资料。以上为最初收录的七条服务，完整目录见[最新索引](sources.md)。未验证实时号源、价格、监护人要求。上线前需要建立定期更新和下架流程。

## 问卷、知识检索和机构转介

通过 npm run build、npm test、npm run verify:business、npm run verify:youth、npm run verify:bridge、npm run verify:browser 和 npm run verify:online-flow。两个视口都使用隔离的 Chrome 会话。

| 设备 | 选择问卷 | 作答 | 结果 | 资料 | 转介 |
|---|---|---|---|---|---|
| 桌面 | [问卷](screenshots/desktop-screen.png) | [题目](screenshots/desktop-instrument.png) | [结果](screenshots/desktop-report.png) | [跨篇检索](screenshots/desktop-knowledge.png) | [沟通单与联系](screenshots/desktop-referral.png) |
| 手机仿真 | [问卷](screenshots/mobile-screen.png) | [题目](screenshots/mobile-instrument.png) | [结果](screenshots/mobile-report.png) | [跨篇检索](screenshots/mobile-knowledge.png) | [沟通单](screenshots/mobile-referral.png) · [联系](screenshots/mobile-contact.png) |

- PHQ-2 从 3 分修改为 1 分，日常受影响时继续显示专业支持。GAD-7 测试漏答、补答到 21 分、主动咨询优先和无诊断分级。欺凌时隐藏分数。不确定安全及沟通单内出现即时危险时中止。
- 在 25 篇本地指南中检索公开片段，核对睡眠与考试的两个独立来源。检索保密问题时，先呈现保密范围。使用受控模型响应完成 PHQ-2 标准问题的两份来源引用，确认无 GAD-7 量表混入、无原始搜索词。无模型时只能本地检索。检索范围有局限，无法覆盖每种说法。
- 勾选、改写后取消勾选问卷总分，文本下载与预览相同，复制测试使用隔离的模拟剪贴板。上海官方跳转在本机被测试代码拦截，检查目标为固定 HTTPS 地址，GET 请求无正文、查询串或来源页，外页无 opener。未向机构发出测试申请。
- 跟进状态覆盖等待回复、已确认、未联系上和改换机构。状态由用户自行填写。回首页和刷新清空，测试浏览器本地存储为空。未使用未成年人真实资料。仅验证本地演示，拟上线版本仍需合规和临床复核。

[PHQ-2 青少年研究](https://pubmed.ncbi.nlm.nih.gov/20368315/)与[中文 PHQ-9 前两项参考](https://www.sbirtoregon.org/wp-content/uploads/PHQ-9-Chinese.pdf)用于问卷与进一步评估提示。[中国青少年 GAD-7 研究](https://pubmed.ncbi.nlm.nih.gov/34946435/)和[中文题目参考](https://projectteachny.org/app/uploads/2022/07/GAD7_Simplified-Chinese-for-Mainland-China.pdf)用于焦虑问卷。题目经过中文阅读调整，未验证在当前人群中的等效性。频繁困扰的求助邀请、城市和机构排序均为产品规则。

本地资料另参考 [NHS 考试压力](https://www.nhs.uk/mental-health/children-and-young-adults/advice-for-parents/help-your-child-beat-exam-stress/)、[学生睡眠](https://www.cdc.gov/healthy-schools/sleep/)、[青少年低落](https://www.nimh.nih.gov/health/publications/teen-depression)、[NHS 焦虑](https://www.nhs.uk/mental-health/children-and-young-adults/advice-for-parents/anxiety-disorders-in-children/)与[身体形象](https://www.unicef.org/parenting/mental-health/teens-body-image)。指南内为短篇中文整理，引用链接可回查。预约方式参考[北京安定医院](https://bjad.com.cn/Html/News/Articles/5068.html)、[上海市精神卫生中心](https://www.smhc.org.cn/jzzn/yylc.htm)、[广州医科大学附属脑科医院](https://www.gzbrain.cn/yydt/info_itemid_33133.html)和[深圳市康宁医院](https://www.szknyy.com/jy/ylfw/jyzn/content/post_940483.html)。使用前须重新核实。

下一步最值得验证的是，给出相关资料和可选择字段的沟通单，能否让青少年在不必分享完整经历的情况下，更愿意与可信赖的成年人一起联系专业人员。

## 真实模型验收

本机使用 [Qwen3-0.6B Q8_0](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/blob/main/Qwen3-0.6B-Q8_0.gguf)，文件 SHA-256 与官方一致。通过 node-llama-cpp 3.22.5 在 Apple Silicon 上推理。阿里云百炼返回 401，DeepSeek 模型列表可读但推理返回 402。两个云端测试只用了公开的首次咨询问题和候选段落，均未启用为当前服务。云端兼容性和失败重试在受控的外部响应替身上验收。

npm run verify:live 使用真实 Chrome、NestJS、Elpis Agent、Skill 和本机千问。只拦截最后的外部跳转。输出顺序和内容由模型在可选公开证据范围内决定，未预置答案。测得从点击到本地响应约 1.3–2.7 秒，仅为当前机器最后一轮的三个样本。

| 环境 | 问卷与检索 | 服务 | 预览 |
|---|---|---|---|
| 桌面 1440 × 900 | PHQ-2 3 / 6，情绪与[返校困难](screenshots/desktop-rag.png) | [武汉市精神卫生中心](screenshots/desktop-regional.png) | [沟通单](screenshots/desktop-handoff.png) |
| 手机仿真 390 × 844 | GAD-7 9 / 21，[担心与紧张](screenshots/mobile-rag.png) | [南京陶老师工作站](screenshots/mobile-regional.png) | [沟通单](screenshots/mobile-handoff.png) |

两个端点都核对了两条公开引用，字段默认关闭，勾选一条后，第二条、未勾选总分和搜索的随机标记都没有进入沟通单。浏览器的本地接口请求体没有搜索词，实际跳转目标与政府或院方链接一致，不带正文或来源页。所有测试使用合成输入，没有提交预约。测试不证明临床效果或实时可接诊能力。

[核对全部知识来源及 14 个城市的 19 条服务](sources.md)

## 问卷后的自由对话

运行 npm run verify:dialogue。桌面与手机仿真均在隔离 Chrome 中使用合成输入，真实调用 Elpis、find-guide 和本机 Qwen3.5-4B。聊天模型生成完整中文回复，在需要资料的轮次附上检索段落。前后端按引用索引从公开库取回材料。问卷开场由本机规则生成，不作诊断。

| 流程 | 首页 | 问卷开场 | 聊天 | 匹配 |
|---|---|---|---|---|
| PHQ-2 4/6，考试压力、睡眠、注意力，上海儿少门诊 | [桌面](screenshots/desktop-writing.png) | [兴趣变化](screenshots/desktop-invitation.png) | [对话](screenshots/desktop-dialogue.png) | [上海](screenshots/desktop-chat-match.png) |
| GAD-7 6/21，返校困难，武汉儿少门诊 | [手机](screenshots/mobile-writing.png) | [难以放松](screenshots/mobile-invitation.png) | [对话](screenshots/mobile-dialogue.png) | [武汉](screenshots/mobile-chat-match.png) |

两条路径都验证了问题不重复、引用可追溯、转介预览不带原话和未勾选分数。改写最后一条后，家庭相处和心理咨询意愿触发南京的新匹配。网络请求检查覆盖当前会话的四轮上下文上限、已知城市与合成姓名电话的基础遮盖、无外部请求和刷新清空。模型故障由浏览器模拟后重试真实模型，保护与危险样例均未调用模型。

支持文案参考 [UNICEF 青少年沟通建议](https://www.unicef.org/parenting/mental-health/conversation-starters-14-18-years)、[UNICEF 网络欺凌指南](https://www.unicef.org/stories/how-to-stop-cyberbullying) 和 [NIMH 何时寻求帮助](https://www.nimh.nih.gov/health/publications/children-and-mental-health)。规则识别可能误判。以上是软件验收，尚无临床验证。下一步应由青少年心理专业人员主导，评估这些追问是否贴合用户原意、何时提出转介最合适。

## 自由生成版

- 服务使用 [Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) 的 [Unsloth Q4_K_M 文件](https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/blob/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_K_M.gguf)，固定提交和 SHA-256。聊天与原有 0.6B 指南摘选分开。隔离进程逐轮新建和释放推理上下文，空闲 90 秒后退出。中止时取消当前生成。
- 模型输入含开场、最多三组历史问答和新消息。前后端独立重建检索结果，最多三篇指南。倾诉时不强塞资料，求助时按用途取证据或用模型重排。展示的是公开资料的中文整理，引用标明了生成时用到的材料，不足以证明每句话正确。
- 初测发现把三周写成三个月、沿用已否认的理解、把遮盖后的手机号当成困扰等问题。已加入时长核查、部分未提及的身体反应检查、联系信息整段遮盖和倾听约束。未通过检查时重试，仍失败则标明本地指引。模型仍可能误读含义、补出原话里没有的细节、问得生硬或错配来源。
- 真实测试仅使用虚构情境。查看[排练后的多轮对话](screenshots/desktop-nuance.png)。建议下一步在专业督导下盲评，重点查看重新表述后是否保留本人原意，以及青少年能否方便地拒绝建议和纠正误解。

预约开场白及代拟消息仅以用户发言为对话事实来源，不再把问卷开场或 AI 上一轮的猜测传给起草步骤。测试曾观察到 AI 把自己曾询问的身体反应写进草稿。加入此前上下文隔离措施，并验证未在本人话语出现的“胸口发闷”会被拦截。草稿只在聊天界面展示，不自动写入转介单，也不会发给机构。任何对外使用前都需要本人核实。

本版编译与 38 项单元测试通过，七项能力声明、业务断言和敏感日志检查通过。Chrome 双端并行验收通过，桌面端另走五轮排练场景、重新生成、跨轮倾听和四轮窗口截断。已复测预约开场白与已知身体反应拦截、并发取消和立即重试。实测截图来自单次生成，文字会变化。

## 智谱云端深聊

云端对话通过独立的服务端配置调用[智谱 GLM-4.7-Flash](https://docs.bigmodel.cn/cn/update/new-releases)。前文的云端失败记录属于早期的指南摘选实验。当前指南仍默认使用本机模型，聊天亦默认本机，切到云端需要单独开启。只用虚构的对话测试，没有使用真实未成年人记录。

- 构建通过，50 项单元测试通过。浏览器资源扫描未发现服务端密钥和环境变量名。业务验证包含七项能力声明、授权后的历史边界、隐私遮盖、转介字段、危险分流及日志样本检查。复测了 `verify:youth`、`verify:bridge`、`verify:dialogue`、`verify:live`。
- `npm run verify:cloud` 使用真实 Chrome、Elpis Agent、Skill 和智谱接口。桌面 1440 × 900 测试拒绝与开启、合照中的言外之意、澄清、同桌沟通草稿与只倾听。剪贴板用浏览器测试替身校验，只复制用户点选的草稿。模拟网络中断后核对本地指引、重新开启云端不带本机聊天记录。模拟慢响应后点「停止等待」，原输入恢复，迟到的响应不能改写草稿。
- 手机仿真 390 × 844 从 GAD-7 到问卷开场，继续描述校门口的害怕、请求返校建议、准备预约、匹配武汉儿少服务和预览转介单。自动检查本地检索段落与原站链接、联系方式和城市遮盖、页面无横向溢出、紧急中断不发出新一轮请求、刷新后恢复本机。未向机构发消息或预约。
- [桌面对话](screenshots/desktop-cloud-reflect.png) · [手机授权](screenshots/mobile-cloud-consent.png) · [手机端转介](screenshots/mobile-cloud-care.png)
- 调试中出现过把“只有我发现”理解为“只有我被裁掉”、替当事人添加愿望、照抄求助问题等现象。分开处理倾听、建议与草稿。用户明确纠正时可使用本人最近的说法，去掉模型先前的猜测。预约草稿移除对模型的求助问题，保留同一句里对下一步的计划。检测不到所有误读，公开资料也不能保证整段回复正确。限流和超时会影响体验，测试中遇到过 HTTP 429。校验失败或服务繁忙时明确标注本地指引。实际使用前须复核草稿、转介信息与云端数据处理条件。
- 后续在专业督导下用未见过的合成对话盲评，检验先理解再提议行动、允许被纠正和不追问，能否让使用者更愿意用自己的话寻求真人帮助。当前测试不验证临床效果。

最后一轮桌面四次回复约 0.9 到 2.2 秒。手机第一条经过一次页面重试，约 5.7 秒，后两条约 3.2 和 1.4 秒。另一次运行首条等待约 23 秒。上述为单次观测，不作为响应时间承诺。合照样例中，模型保留了“只有我发现”这一点，但对当事人希望别人理解什么仍有猜测，可能忽略被遗漏的失落感。

## 本次回顾与长对话

使用 [UNICEF 青少年沟通资料](https://www.unicef.org/parenting/mental-health/conversation-starters-14-18-years) 复核倾听与尊重青少年感受的方向，按 [NIMH 儿童与青少年心理健康资料](https://www.nimh.nih.gov/health/publications/children-and-mental-health) 复核持续时间、日常影响与求助提示。具体对话、关键词和排序均为产品实现，尚无临床有效性验证。

- 复现过旧版第七轮无法回查第一轮、普通同伴聚餐误触饮食困扰。新增单元用例覆盖前文摘录、表达修正、语气变化、代词、单纯倾诉、服务类型与城市变化、历史中的敏感信息、来源和时长检查。共 64 项单元测试。复测既有问卷、转介、云端授权、本机指南、本机自由对话。所有内容均为合成案例，未接触真实青少年。
- 在 1440 × 900 的 Chrome 页面通过智谱、390 × 844 的 Chrome 手机仿真通过本机千问完成九轮对话。第六轮在最近四轮之外找到了第一轮的蓝鲸海报。第七轮从倾听转至同伴沟通，核查被引用的资料。第八轮按用户提供的上海及心理咨询偏好匹配，核查转介预览无海报故事。第九轮重新开始后，模型请求不带前面的聊天，刷新后清空。未对外预约、拨号或发送沟通单。
- [云端的情绪变化](screenshots/desktop-memory-change.png) · [桌面回顾](screenshots/desktop-memory-review.png) · [手机回顾](screenshots/mobile-memory-review.png) · [找回第一轮](screenshots/mobile-memory-recall.png) · [引用与草稿](screenshots/desktop-memory-advice.png)
- 回顾面板按原话整理，点击跳转。下一轮上下文预览依据草稿动态生成。模型读取最近三组问答、本条消息、开场、最多四段更早的本人原话。云端另有新授权范围，不自动转送本机记录。选择性摘录可能漏掉细节，措辞校验不能证明含义全部正确。
- 实测中云端有过超时，本机有过错误地表示没有看到前文。已分开处理回忆与开放式讨论，限制明显的武断归因、无依据的延伸和部分隐含追问。模型仍会误读语气、添加未提及的细节、偶尔只复述原话。遇到明显偏差请停止沿用这段上下文，核实信息后再使用草稿。实际使用前优先在专业督导下盲评用户能否放心反驳、纠正和选择真人求助。

最后一次九轮复测中，本机全程无需重试。云端第 1、5 轮分别点了一次页面上的重试后通过。两端都在第 6 轮找回了最初的作画内容。人工回看发现云端一度混淆了贴海报的人，本机回忆答句也有过人称不够自然的情况。测试通过指流程与指定断言通过，不代表所有事实与情绪解读都正确。

## 时光笺与跨次回访

仅用虚构事件和独立浏览器配置测试。这里的三次访问由浏览器时钟模拟，覆盖了刷新与重新解锁，未进行真人长期跟踪。此增量取代早期文档中青少年版完全不使用浏览器存储的描述。

- `npm run build` 通过。构建时校验 TypeScript 和 Vue。71 项单元测试通过。业务检查覆盖 8 条能力声明、授权、检索、导出、加密及日志和 Trace 中的合成标记。
- `npm run verify:youth`、`npm run verify:bridge` 在 1440 和 390 像素下通过。两种问卷、题目修改、漏答、求助保护、城市筛选、转介单及清空使用合成内容。未向机构发送资料或办理预约。
- `npm run verify:keepsake-privacy` 在 375 像素下通过。模拟空闲 601 秒、另一标签页清除、换话题、写笺时触发安全中断。对话请求被拦截用于核验，测试不依赖云服务。
- `npm run verify:keepsake -- --local` 在手机宽度使用本机 Qwen3.5-4B，`npm run verify:keepsake -- --cloud` 在桌面宽度使用智谱 GLM-4.7-Flash。先记录 23 天前的蓝鲸海报事件和「委屈」，再记录 8 天前的解释和「轻松」。第三条有关琴谱的记录只修改，未选择。第三次访问核对错误口令、日期、开启前无生成请求、两张预览及模式授权。四轮分别检查回访提问、找回蓝鲸、同伴相处建议、上海心理咨询匹配。核查原文链接、转介单无笺文、停止后下一次请求不携带先前内容、从本人发言保存、删除与刷新、清除整库。
- 两个真实模型都完成过四轮。云端曾遇 HTTP 429，已延长退避。当本次请求明确寻求行动建议、最新笺与当前主题及本地检索首项一致时可直接使用本地选段。限流、超时或输出未通过验收仍可能需要页面重试。生成失败会标明本地指引。本机和云端均出现过人称错置、推测同学动机或补写未提到的日常场景，已增加相应校验和重试提示。自动化只核对指定断言，不能排除其他误读。

[桌面回访](screenshots/desktop-notes-chat.png) · [桌面建议](screenshots/desktop-notes-advice.png) · [手机时间线](screenshots/mobile-notes-timeline.png) · [手机授权](screenshots/mobile-notes-consent.png) · [手机建议](screenshots/mobile-notes-advice.png)

### 数据边界

时光笺按站点保存在当前浏览器，使用 [Web Crypto deriveKey](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey) 派生不可导出的 AES-GCM 256 位密钥。PBKDF2-HMAC-SHA256 使用 600000 次迭代，参数参考 [OWASP 口令存储指南](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)。每次建库使用随机盐，每次写入使用新随机 IV。口令和派生密钥不写入站点存储。关闭记忆会删除该站点存储项，无法保证清除设备备份。弱口令、已解锁的页面、同源脚本及恶意扩展仍有风险。仅限个人设备使用虚构资料体验，不能据此认定已完成安全审计。

回访仅发送本人选中并核对的片段、相对天数及自选感受，另有正常对话上下文。基础遮盖不能保证匿名。切换模式、开始新话题或停止使用不会撤回已经发送的请求。退出本段对话可清除屏幕上的历史内容。服务商的留存和未成年人数据处理仍需审查。旧记录可提示检索主题，旧的城市、症状时长、日常影响及就诊意愿不会作为本次的默认筛选。机构服务和接诊要求仍需通过官方渠道确认。

下一轮希望检验，青少年能否看懂「本机保存」与「这次允许模型使用」的区别，以及带着本人选定的细节回来时，是否更愿意纠正 AI 或继续说下去。开展真实用户研究前需完成心理专业、隐私及未成年人保护审查。

### 最后一轮实测

`npm run verify:dialogue` 桌面及手机宽度均通过，含重新生成、只倾听、纠正、转介与危险中断。开发中这一套测试偶发回复校验失败，缩短了重试提示并对只倾听场景单独组织上下文。再次运行时光笺测试，本机连续四轮通过，智谱第三轮经一次页面重试后四轮通过。两端都准确找回了蓝鲸海报并核对了指向 NHS 同伴交往资料的链接。人工回看仍有个别用语不自然，建议不能视为专业评估。

## 对话入口与按需工具

`npm run verify:entry` 通过。使用隔离 Chrome 浏览器模拟 1440×900、820×720、390×844 和 320×640 四种视口。检查无常驻导航，桌面弹窗和手机底部面板可通过 Esc 关闭，焦点回到触发按钮。点击开场句会填入输入框，不触发请求。查看求助指南、机构后能返回原对话且保留草稿，拒绝切换时不清空，确认后可以开始问卷。紧急入口可独立使用。该用例拦截模型回复，专门检查界面交互。

构建、71 项单元测试及业务验收通过。另以 `verify:youth` 和 `verify:bridge` 回归短问答、两种量表、机构匹配、转介与保护分支。仅使用合成场景。桌面及手机均保留现有隐私说明和时光笺入口。

[桌面首页](screenshots/desktop-entry-home.png) · [桌面工具](screenshots/desktop-entry-tools.png) · [手机首页](screenshots/mobile-entry-home.png) · [手机工具](screenshots/mobile-entry-tools.png)

## 单一入口与上下文

本次替换开场句和切换问卷前的清空提示。用户可以直接输入，首次访问时也可以点「带我开始」。只有明确、简短的工具请求会直达相应页面，识别在本机进行。确认问卷前可以退出。对话中提交问卷后保留问卷前的对话和草稿。与填答相关的追问出现在原会话中，可从那里查看结果。

构建、73 项单元测试和业务验收通过。浏览器中用合成数据检查了以下路径。

- `verify:entry` 在 1440×900、820×720、390×844、320×640 通过，覆盖输入法合成期间的 Enter、Shift+Enter 换行、Esc 和焦点返回、三种文字指令、聊天中填写问卷、回看建议后继续写、紧急退出。320 像素用例同时验证减少动态效果。此套测试拦截模型请求。
- `verify:dialogue` 使用本机 Qwen3.5-4B 检查桌面和手机自由输入、多轮纠正、重新生成、咨询匹配、清空及求助中断。
- `verify:youth` 与 `verify:bridge` 覆盖桌面、手机宽度的短问答、年龄与安全分流、问卷漏答和修改、资料出处、机构匹配、转介单预览与下载。预约链接只在测试环境中核对，没有把信息发送到机构。
- `verify:live` 使用本机 Qwen3-0.6B 检索公开资料，核对引用和机构跳转。
- `verify:keepsake -- --local` 用本机 Qwen3.5-4B 在三次模拟访问中测试授权回访、四轮追问、资料匹配与撤销。`verify:keepsake-privacy` 检查闲置锁定、跨标签撤销和安全中断。

[桌面首页](screenshots/desktop-entry-home.png) · [手机首页](screenshots/mobile-entry-home.png) · [按需工具](screenshots/mobile-entry-tools.png) · [问卷结果](screenshots/desktop-report.png) · [聊天中匹配机构](screenshots/mobile-chat-match.png) · [回顾](screenshots/mobile-memory-review.png)

`npm run verify:continuity -- --local` 首次在第七轮遗漏了事件细节。检查发现，原来的草稿提示要求保留匹配到的最后一段情绪原话，容易忽略当事人讲过的事。已移除该要求，明确区分拟稿与一般对话，检查第一人称、事件细节及部分未经本人提出的请求。复测通过九轮，含早期原话回忆、拟稿引用、机构转介、话题重置与刷新清空。[手机实测](screenshots/mobile-memory-advice.png)

本轮未向云端发送对话。浏览器尺寸模拟不能完全覆盖真机键盘和系统差异。模型输出仍可能偏离本人的意思，拟稿需要本人核对。以上结果仅供本机演示，不构成临床验证。

## 问卷与咨询整合

此前的问卷整合版本中，「带我开始」进入可以打字的对话。工具只有「专业心理问卷」及「咨询与求助」。页面用本地规则完成计分和对话开场，发送消息时才把相关提示带给所选模型。当前会话只保留最新一份问卷。

构建、76 项单元测试、业务验收通过。合成用例检查了 PHQ-9 九项题序、参考值边界、漏答、零分、原表附加题、GAD-7 计分、中文表选项差异及第九项优先真人帮助。即使前面跳题也应触发保护，不发起模型调用。验证范围见[来源与限制](sources.md)。

隔离浏览器验证了 1440、820、390 和 320 像素宽度的工具入口与问卷返回。验证从首页和已有聊天完成量表、返回后草稿不丢失、查看本次报告、重新答题、机构和指南共用搜索框、关闭应用后清空。核对模型请求中有相关的开场语，没有应用附加的量表名称、逐题作答和分数。本机千问完成多轮对话和公开资料摘选，转介样例检查上海、武汉和南京。未向真实机构提交资料，未用真实用户数据或调用外部云端模型，未验证临床效果。

[新工具面板](screenshots/mobile-entry-tools.png) · [中文量表](screenshots/mobile-screen.png) · [对话反馈](screenshots/mobile-feedback.png) · [报告](screenshots/mobile-report.png) · [指南与机构](screenshots/mobile-entry-lookup.png)


## 问卷主动回应与湖畔空间

此节更新上方有关问卷开场的流程。分数仍在本页按原题计分。仅在开启主动回应、量表完整且有相关困扰时，完成事件才触发模型。开场不占用本人发言轮次，不引用资料作为本人经历。咨询建议按对话检索，公开段落来自服务端知识库。所有演示均使用虚构内容。

| 检查 | 结果 |
| --- | --- |
| 构建、单元、业务 | 构建通过，87 项单元测试通过。业务检查覆盖资料来源、纠正、安全和隐私。 |
| 本机模型 | 真实千问生成问卷开场和后续对话。检查了主题线索、生活影响、可查看的依据、城市及儿少服务方向、准备转介和三轮后不再附加问卷摘要。 |
| 合成练琴案例 | 先聊晚自习和练琴，再提交含睡眠及精力线索的 PHQ-9，继续说出担心、询问睡前能尝试的办法、提出上海儿少门诊需求。验证未把假设中的批评写成已发生的事件，未把聊天原话加入默认沟通单。 |
| 授权与打断 | 浏览器拦截并模拟云端与延迟请求。检查云端另行勾选、隔离之前本机聊天、撤回、倾听模式、草稿、抢先发送后丢弃迟到的邀请。云端服务端使用模拟响应检查字段遮盖与权限。 |
| 页面 | 320、375、390、820、844、1440 像素宽度验证湖面停留和心情草稿。另测桌面和手机的专业问卷、漏答、修改答案、安全分支、两项工具入口、转介和来源。 |

模型会有波动。测试期间发现过邀请生成失败、重复问频率、暗示答案、倾听时补写未经报告的动作和把担心改写成事实。现有校验和重试用于降低这些问题，不能保证每次都理解正确。未进行真实青少年试用、临床有效性研究、真实云端质量评估或机构预约。资料出处供核对，模型回复与用户准备分享的内容都需要本人确认。

[聊天后答题](screenshots/follow-welcome.png) · [继续倾听](screenshots/follow-thread.png) · [建议及依据](screenshots/follow-source.png) · [手机体验](screenshots/mobile-invitation.png)

## 保护话题在原对话中继续

本次使用隔离 Chrome 和虚构输入。以下记录更新早期版本中「输入危险词即跳转」「披露欺凌会进入独立保护页」的验收预期。

| 验证 | 观察 |
| --- | --- |
| 编译和业务检查 | `npm run build`、`npm test` 94 项、`npm run verify:business` 通过。包含时间、否定、主体、假设、转折、上下文短答、持续受伤、证据和数据隔离。 |
| 对话首轮 | [手机](screenshots/mobile-care.png)和[桌面](screenshots/desktop-care.png)输入「被同学欺负」，原话、回应和输入框可见。没有强制机构卡或紧急页。修改危险草稿不清空会话。 |
| 手机对话 | 安全、怕报复、只想倾诉、再次遭受现实伤害。家庭伤害、不确定、无法离开。情绪危机、否认当前想法、报告刚刚服用大量药物。上述确认不依赖生成。 |
| 桌面对话 | 确认安全后讲到画被贴在黑板上，追问如何保护自己，展开[资料依据](screenshots/desktop-care-rag.png)，说明城市和门诊偏好并查看上海机构，随后返回原对话。 |
| 问卷 | 入口分开处理不确定和已知危险。PHQ-9 第九项非零后不显示分数，保留输入，提示找可信成人和专业评估。否认当前想法后聊朋友吵架，请求只含允许使用的新表达和一般背景。 |
| 隐私 | 手机模拟云端同意与模型保护提示，确认安全内容没有触发请求，换话题后的请求不带此前披露。模拟风险提示后聊天历史和输入框仍可见。保护消息不自动保存，已保存的其他时光笺不受清空本次对话影响。 |
| 相关回归 | `verify:youth`、`verify:dialogue`、`verify:bridge`、`verify:shore`、`verify:entry`、`verify:follow-privacy`、`verify:keepsake-privacy` 覆盖自由输入、修改、问卷、来源、导出、草稿、不同屏幕、记忆和授权撤销。 |

核心路径可用 `npm run verify:care` 重跑。本机使用真实 Qwen3.5-4B，云端接口由测试模拟。本轮没有向真实云服务发送案例，也没有联系机构或触发真实救援。模型曾重复安慰、推测对方不想继续画画或把求助延后。新增生成要求、校验和失败回退，不能保证完全避免误解。分流规则和演示仅用于验证产品行为，尚未通过临床验证。[交互依据与适用边界](sources.md)
