# Pelican Rider · 鹈鹕画线大乱斗

四只鹈鹕，一张草稿纸，两分钟友尽。

**[在线试玩 Pelican Rider](https://meathill.github.io/pelican-rider/)**（桌面浏览器，键盘和鼠标）

在桌面浏览器里边骑边画。你搭的桥对手也能用，你拆的桥可能正是自己要走的路。两分钟内净成绩最高的鹈鹕获胜，相同成绩按先到者优先。

## 开始玩

已有单文件版时，直接用浏览器打开 `output/pelican-rider.html`，单人游戏无需联网。和朋友玩推荐使用 HTTPS 或本地预览，选择「多人联机」创建房间，分享六位房间码。

- 点击「单人开赛」直接对战三只 AI。点地图名或难度打开缩略图弹窗。选择地图、难度后点完成，Esc 取消。
- 准备阶段有 15 秒。拖动自己的鹈鹕选位，提前画坡，或在右侧自由涂鸦。支持多色、橡皮、撤销和清空，自动保存到本机。开赛收起面板，保留涂鸦。
- 自行车自动前进。按 `Q` 选画笔、`E` 选橡皮，左键拖动使用，右键临时擦除。自己的线免费擦。净成绩等于最远水平距离减去擦掉的公共线和他人线长度，最低零米。重跑不增加额度。
- 点顶部追踪按钮或按 `1–4` 看其他选手，仍控制自己的鹈鹕。画线或擦除时镜头固定，松手继续追踪。按住 Shift 拖动或用中键平移，再选人恢复追踪。
- `A/D` 或左右键控制倾斜，双轮着地时按空格跳跃。滚轮缩放，`Esc` 打开设置，联机时比赛继续。
- 摔车后按 `R` 立即回最后安全点，或选择回起点。2.5 秒后自动回场，保留成绩和擦除额度。
- 语音须手动开启，默认按住 `V` 说话。用 `F9` 开始或停止录像，在结算页下载最近一段。自动录像和录入语音默认关闭，视频仅在本地生成。

## 开发与构建

使用 Node.js 24+ 和 pnpm。技术栈为 TypeScript、Canvas 2D、Planck、Trystero、WebAudio 和 OpenGame SDK。

```sh
pnpm install --frozen-lockfile
pnpm run dev
pnpm build
pnpm run preview
pnpm run portable
```

标准构建输出到 `dist/`，使用相对路径。预览默认使用 5195 端口。`portable` 另外生成可双击的单文件。第三方许可见 [third-party.txt](public/third-party.txt)。

推送到 `main` 后，[GitHub Actions](https://github.com/meathill/pelican-rider/actions/workflows/pages.yml) 会检查格式和类型、运行测试、构建并将 `dist/` 发布到 GitHub Pages。也可从工作流页面手动触发。

联机使用公共 Nostr 信令与 WebRTC。快速匹配等待 6 秒，空座由 AI 补齐。房主模拟比赛，其他玩家掉线由 AI 接管，房主离开会结束本局。公共中继可用性和双方网络环境会影响连接，未配置专用 TURN。

OpenGame 环境下分别提交单人与联机成绩。脱离平台时按模式在浏览器保存个人最佳和最近十局。参赛前须在平台预览中验证邀请、排行榜、语音权限及审核状态。

[测试指南](TESTING.md) · [设计文档](PRD.md) · [OpenGame Game Jam #1](https://opengame.io/jam)
