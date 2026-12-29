# 雾谷孤站 · Fogbound Station

毒雾封锁了雾谷站。站上只剩你一名调度员，空气滤芯还能用五天。白天铺设临时轨道，夜间遥控双端机车 D-07 出站。找齐三段密码，再亲自登上列车，从北线隧道撤离。

这是一款中文单人 3D 调度解谜游戏。场景和音效在本机实时生成。游戏不需要联网或注册。

## 启动

已有构建时，可直接运行 Linux 桌面版 `./build/FogboundStation`，或在支持 WebGL 的浏览器里打开单文件版 `build/Fogbound-Station.html`。两个版本分别保存进度。

如果刚从仓库克隆源码，在仓库根目录选一种方式启动。

| 方式 | 命令 | 环境 |
| --- | --- | --- |
| 本地开发 | `python3 -m http.server 8000 --bind 127.0.0.1` | Python 3，访问 [本地游戏](http://127.0.0.1:8000/) |
| 生成离线版 | `node scripts/build.cjs` | Node.js，生成 `build/Fogbound-Station.html`，可单独复制 |
| 构建 Linux 桌面版 | `./scripts/build-linux.sh` | Node.js、C++20、pkg-config、Qt 6 WebEngine Widgets、rcc 和 SDL3 |

桌面版内嵌所有游戏文件，运行需要系统的 Qt 6 WebEngine 和 SDL3 动态库。用 `./build/FogboundStation --self-test` 可以在独立测试配置中验证启动、选站和存档。浏览器直接从磁盘打开时请选离线版，源文件 `index.html` 需要通过本地服务器读取材质。

## 一个班次

1. **白天在站台巡视。** 打开调度图，选择一个站点。点击空地添加途经点，避开红色干扰区。拖动可平移放大的地图。再次点途经点可移除，右键可撤销。初始钢轨上限为 165 米，每次返站后可重复使用。
2. **夜间派出 D-07。** 车头、跟随和地图三种视角可以切换。列车经过补给箱 7 米内时会自动回收。钢轨箱将上限提高 40 米，滤芯箱增加一天，每箱只能回收一次。
3. **抵达后远程调查。** 广播塔需要调谐电台，变电所需要接通正确的电流，检修库需要密封逃生舱。调试不消耗滤芯，错误提交和每次返站各消耗一天。滤芯用完即失败。医务站可多取两枚滤芯，带回的登记册还会影响结局。
4. **解锁北线。** 找齐三段线索后选择北线隧道，登车撤离。在闸门前可打开日志，按电台呼号、供电编号、舱室编号的顺序输入密码。新一局会重新生成密码和谜题参数。

## 手柄

连接手柄，切回游戏窗口，按任意键唤醒。进入「游戏设置 → 手柄布局」可选自动识别、Switch、Xbox 或 PlayStation。选项会随本地设置保存。不同布局会同时改变确认、返回的位置和提示图。每个面键提示都显示四个键，金色表示当前要按的键。鼠标或键盘操作会切回对应提示。断开正在使用的手柄时，游戏会暂停。

| 布局 | 确认 | 返回 | 左侧面键 | 顶部面键 | 日志 / 暂停 |
| --- | --- | --- | --- | --- | --- |
| Switch | A（右） | B（下） | Y | X | − / + |
| Xbox | A（下） | B（右） | X | Y | View / Menu |
| PlayStation | ×（下） | ○（右） | □ | △ | Create 或 Share / Options |

- 菜单和调查界面用方向键或左摇杆选择，右摇杆滚动。站台用左摇杆移动，右摇杆环视，按住右扳机快走。
- 调度图用方向键换站，肩键切换站点和物资，左摇杆移动光标。确认键选站或在空地放置途经点。左侧面键撤销，顶部面键发车。扳机缩放，右摇杆平移，按下右摇杆恢复全图。按下左摇杆清空线路。
- 行车时确认键切换倍速，顶部面键切换视角。调查时请按下方提示操作。检修库左侧面键可查看提示，在隧道则用于退格。

Linux 桌面版通过 SDL3 读取手柄。浏览器版使用 Gamepad API 的标准按键顺序。如果浏览器没有检测到设备，可以使用桌面版。部分转接器会把手柄报告为另一种型号，可在设置中手动切换布局。

## 键鼠与触屏

| 按键 | 功能 |
| --- | --- |
| WASD、Shift | 行走、加快脚步 |
| 拖动鼠标 | 在站台环视，行车时短暂转动镜头 |
| E | 阅读附近纸条或打开调度图 |
| M | 在站台和调度图之间切换，行车时切换地图 |
| 滚轮、Z、右键 | 缩放地图，撤销线路操作 |
| C、空格 | 切换行车视角，切换 1 倍和 3 倍速度 |
| J、H | 调查日志、值班手册 |
| Esc、F | 暂停或返回、切换全屏 |

触屏上可以在站台左侧滑动行走，右侧滑动环视。调度和调查可直接点按。画面卡顿时，可到游戏设置将渲染精度改成“流畅”，也可关闭镜头晃动。

进度自动写入当前浏览器或桌面版的本地存储。行车中断后可从主菜单继续。切换浏览器、端口、离线文件位置或清理站点数据可能导致原存档不可用。开始新一局会覆盖旧存档。

## 开发与测试

- `src/engine.js`、`valley.js`、`train.js`、`world.js` 负责几何体、材质、天气、灯光和镜头。
- `src/rules.js` 计算铺轨路径和物资，`dispatch.js` 处理行车、调查、读档和结局。两者均可在 Node.js 中运行。
- `src/game.js` 处理输入、存档和游戏循环。`chart.js`、`ui.js`、`game.css` 负责地图和界面，`sound.js` 合成风声、引擎声和机械音效。
- `src/controller.js` 处理按键、摇杆和布局，`src/pad-ui.js` 管理手柄焦点和操作提示，`src/native-pad.h` 将 SDL3 输入传给游戏。
- `src/desktop.cpp` 是 Linux 窗口入口。构建结果不纳入源码版本控制。
- `assets/` 存放材质和美术记录，`lib/` 包含 Three.js r160 及其 [MIT 许可证](lib/THREE-LICENSE.txt)。

规则测试只需要 Node.js。浏览器测试使用 Playwright 和 Chromium，可用 `CHROME` 指定浏览器路径。Linux 上可设 `GPU=1` 使用硬件加速，设 `SHOTS` 可保存过程截图。

```sh
node --test tests/dispatch.test.cjs
node scripts/build.cjs
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/play.cjs
NARROW=1 node tests/play.cjs
node tests/gamepad.cjs
```

`node tests/gamepad.cjs` 使用模拟手柄测试三种布局、热插拔和通关。Linux 桌面版可用 `./build/FogboundStation --pad-test` 验证 SDL 虚拟手柄操作，或连接真实设备后用 `./build/FogboundStation --check-controller` 查看识别结果与确认键位置。

`tests/play.cjs` 在新的浏览器上下文中运行，覆盖选线、暂停、读档、收集、四处调查、撤离、失败及重开。`tests/scene.html` 保留原始静态场景预览，`tests/render.cjs` 输出三张场景截图的 Base64 数据。
