# 心屿第一版验收记录

本机 Node 22.22.0，npm 10.9.4，@fsiaonma/elpis 3.0.0，Vue 3.5.48。使用新建项目和合成材料。未使用真实个人记录或外部模型密钥。

| 验收 | 结果与证据 |
| --- | --- |
| 构建与启动 | npm run build、npm run dev 通过。tsc、vue-tsc、Elpis Vite 成功。lsof 实测仅项目服务监听 127.0.0.1:8043，未开启 HMR。 |
| 单元测试 | npm test 通过 10/10。含跨记录的修正依赖、跳过和否认、导出字段、临时状态、删除、危险分流及模型异常。 |
| 业务脚本 | npm run verify:business 通过。mind.extract 和 mind.export 的 CLI 引用检查通过。独立比较 lines 和 body，验证仅勾选同事事件和私密前旧勾选两种情况。 |
| 实际 Agent | 通过同源签名接口调用 Elpis LangGraph 的 mind 和 read-entry。固定样例返回正确片段。未提供会话、串用令牌、重放、跨来源、无同意、内置 AI 接口均被拒绝。直接发送危险测试材料返回 stop。 |
| 浏览器 | npm run verify:browser 通过。Chrome 1440×900 和移动仿真 390×844。两端走完示例、跳过、手动联系与撤回、两次独立输入、引用、修正、刷新、设私密、勾选、姓名替换、复制、删除、修改、撤回、记忆关闭、清空、危险分流、错误重试、未授权 403。无页面异常或横向溢出。 |
| 在线模式端到端 | npm run verify:online-flow 通过。独立 9043 测试服务，使用动态合成文本与真实 Chrome、NestJS、Elpis Agent 和 Skill，仅将最末端 HTTPS 调用替换为进程内测试响应。取消授权后零调用，非法引文被拒，重新授权后只发送当次输入，成功确认后刷新和提纲投影均通过。测试服务已关闭。 |
| 存储检查 | 查看 localStorage、出站请求列表、项目 logs、.elpis 和测试目录。确认前刷新无草稿，删除后关联和家人文字消失。离线全流程无 POST 或跨源请求。模拟在线授权前无正文请求。初轮框架文件只含固定指令及状态，已移到 .test-run/initial-elpis。最终配置丢弃 Trace 与框架记忆，验收后 .elpis 无文件，application.log 为 0 字节。 |
| 已修复 | 首轮勾选后 Vue 未跟踪新增选项，改为枚举所选键后复测。手机端补了折叠卡片。后续沿用修正的联系追溯原始来源，避免隐私或删除后继续导出。 |

## 截图

| 设备 | 书写 | 待确认 | 用户修正 | 仅选同事事件并替换姓名 |
| --- | --- | --- | --- | --- |
| 桌面 | [首页](screenshots/desktop-home.png) | [虚线](screenshots/desktop-map.png) | [实线](screenshots/desktop-corrected.png) | [预览](screenshots/desktop-outline.png) |
| 手机 | [首页](screenshots/mobile-home.png) | [虚线](screenshots/mobile-map.png) | [实线](screenshots/mobile-corrected.png) | [预览](screenshots/mobile-outline.png) |

## 未验证与复核项

无项目模型配置。模型成功响应、无配置、超时和非法格式用替身验证，未验证第三方服务联网、实际延迟或自由输入提取质量。真实移动设备与其他浏览器未实测。规则和文案参考 [WHO 的公开指引](https://www.who.int/news-room/questions-and-answers/item/suicide)，对紧急危险提示立即联系紧急服务和可信真人。需心理专业人员复核触发范围、措辞、误报与漏报处理。仅供单人本地试用。
