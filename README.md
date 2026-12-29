# 雾谷孤站 · Fogbound Station

这是开发暂停时的源码快照。玩家被困在毒雾围住的站台，需要在白天规划轨道，夜里派出 D-07 无人列车调查沿线地点，收集线索后从北线隧道撤离。

当前可预览 3D 场景。完整操作界面、昼夜调度、调查交互和独立可执行版尚未完成。

## 场景预览

在工程根目录使用本地静态服务器，例如运行 `python -m http.server 8000 --bind 127.0.0.1`，打开 [站台测试场景](http://127.0.0.1:8000/tests/scene.html)。页面显示静态渲染的站台。

## 文件

- `src/engine.js` 包含批量几何体、材质、灯光辅助函数和天空着色器。
- `src/valley.js` 构建站台、沿线建筑、植被和工业设施。
- `src/train.js` 构建双端机车、钢轨和轨枕。
- `src/world.js` 管理相机、天气、昼夜光照和列车位置。
- `src/rules.js` 包含铺轨计算、障碍、资源和调查进度规则。
- `assets/` 包含 WebP 材质及生成提示词记录。
- `lib/` 包含 Three.js r160 和对应的 MIT 许可证。
- `tests/scene.html` 和 `tests/render.cjs` 是当前场景预览和渲染检查。后者从工程根目录运行，依赖 Node.js、Playwright 和 Microsoft Edge，标准输出包含三张画面的 Base64 数据。
- `src/windows/`、`scripts/` 和 `build/` 为后续构建预留。
