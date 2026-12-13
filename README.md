# Pelican Rider（暂定中文名：鹈鹕骑行 / 鹈鹕画线大乱斗）

4 只骑自行车的鹈鹕在同一张笔记本纸上边骑边画线：给自己铺路，给别人使坏，用橡皮擦拆掉对手的桥。2 分钟内跑得最远的鹈鹕获胜。

致敬 Free Rider / Line Rider 的画线物理玩法，以及 AI 圈的「鹈鹕骑自行车」梗。

- 🎯 目标赛事：[OpenGame Game Jam #1](https://opengame.io/jam)，赛道 **Party, Social & Sandbox**
- ⏰ 截止：**2026-12-19 15:59（上海时间）**
- 🏆 可跨投 Chroma Awards Season 2（2027-01-08 截止）

## 核心玩法

- **准备 15 秒**：在起始框里放置鹈鹕、给鹈鹕涂鸦（眼睛、帽子等标识）、提前画线或挖坑。
- **竞速 2 分钟**：自动前进 + 倾斜 / 小跳，鼠标实时画线、擦线；每人颜色不同，所有线对所有人生效。
- **行程换橡皮**：擦自己的线免费无限；擦别人或公共地形的线，要用自己骑出来的距离 1:1 兑换。
- **重生选择**：摔出界后显示成绩，可选「原地重生」或「起点重生」（明修栈道，暗渡陈仓）。
- **模式**：单人 + 3 只 AI 鹈鹕（离线可玩）、快速匹配、房间码联机（纯 WebRTC，无游戏服务器）。
- **附加**：同步语音聊天（默认关闭、按需开启）、本地录像并下载回放视频、OpenGame 排行榜、中英双语。

## 文档

- 完整设计与实现说明：[PRD.md](./PRD.md)

## 开发（计划）

```bash
npm install
npm run dev      # 本地开发
npm run build    # 输出 dist/，index.html 在根目录
```

技术栈：Vite + TypeScript + Canvas 2D + Planck.js（物理）+ Trystero（WebRTC）+ @opengamehq/sdk。

发布到 OpenGame：

```bash
npm i -g @opengamehq/cli
opengame setup
opengame check . --build
opengame deploy
```
