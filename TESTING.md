# 回归测试

```sh
pnpm run check
pnpm run typecheck
pnpm test
pnpm exec opengame check . --build
```

物理压力用例在四车、6,000 段玩家线下测量 300 步，要求第 95 百分位小于 8 ms。用 `pnpm exec vitest run tests/physics.test.ts --reporter=verbose` 查看数值。该用例测模拟耗时，浏览器帧率单独测量。

## 浏览器

需要本机安装 Chrome。先运行 `pnpm build`、`pnpm run portable`，再运行 `pnpm run preview`，保持 5195 端口可访问。另开终端依次执行，截图保存在 `output/playwright/`。

| 命令 | 验收范围 |
| --- | --- |
| `node scripts/editor.ts` | 绘图、试骑返回、撤销重做、另存为、跨浏览器导入导出、非法文件拒绝和自制图开赛 |
| `node scripts/prep.ts` | 中英文选图、取消、涂鸦保存和撤销 |
| `node scripts/camera.ts` | 离线单文件追踪切换、Q/E、平移与落笔 |
| `node scripts/portable-smoke.ts` | 完全断网打开单文件、中文菜单、切图、倒挂回环 |
| `node scripts/solo.ts` | 加载后断网、缩放、中英切换、涂鸦、画线、翻车重生、帧率、录像下载、成绩与再开 |
| `node scripts/room.ts` | 两人房、客机画线、模拟麦克风、整局结果一致 |
| `node scripts/room.ts --four` | 四个隔离浏览器上下文完成同一场，逐一比对结果 |
| `node scripts/room.ts --custom --four --invite` | 房主选本地断桥图，其他选手通过链接或房间码加入，逐端验证结算和本地纪录 |
| `node scripts/fallback.ts` | 快速匹配、房主退出、无录像 API、麦克风拒绝 |

完整对局约 135 秒。联机脚本会使用公共信令，运行时保持设备唤醒。模拟麦克风只验证媒体接入，跨网络语音质量需在真实设备另测。OpenGame 本地检查不包含平台审核或线上成绩写入。


公共信令不可用时，给 `room.ts` 和 `fallback.ts` 添加 `--local-relay`。Playwright 在测试进程内转发 Nostr 信令，WebRTC 数据通道和游戏逻辑照常运行。该模式只能验证本机浏览器间互联，需与公共中继实测结果分开记录。
