# 津夜 · 海河奔涌

用 Three.js 沿天津街头走一圈。镜头从和平商圈压缩的街景展开，穿过天津之眼的金色轮缘，再随海河的水光来到津湾广场。三段共 24 秒，街道、桥面、行人和转场共用一个以毫秒计时的时钟。

## 先看实时画面

准备 Node.js 22、Python 3 和支持 WebGL 2 的浏览器。首次安装会下载 Three.js 与 Playwright。

```sh
npm install
python3 -m http.server 4178 --bind 127.0.0.1
```

打开 [实时预览](http://127.0.0.1:4178/scene.html?play&scale=.5)。点击画面或按空格暂停、继续。显卡负担较重时可以把 `scale` 调到 `.35`。去掉 `play` 后，页面停在首帧，便于从控制台调用 `window.render(8000)` 观察转场。

## 沿时间线修改

| 时间 | 场景 | 入口 |
| --- | --- | --- |
| 0–8 秒 | 街口、夜市与行人步态 | `scene.html`、`market.js`、`night-street.js`、`gait.js` |
| 8–16 秒 | 永乐桥、摩天轮与岸边灯光 | `eye-stage.js` |
| 16–24 秒 | 津湾广场、解放桥与烟花 | `jinwan-stage.js`、`sky-show.js` |

镜头轨迹集中在 `camera-path.js`。调整 `transitions.js` 后，优先检查第 8 秒、第 16 秒前后各几帧，观察光圈与水浪能否接住下一场的运动。

## 离线导出

需要可从命令行调用的 FFmpeg，且支持 libx264。先渲染小样，再决定是否输出完整 60 fps 版本。

```sh
npx playwright install chromium
npm run preview
npm run render
```

输出分别为 `preview.mp4` 和 `tianjin-tide.mp4`。导出时会覆盖同名文件。可用 `node render_fast.mjs scene.html demo.mp4 --from=7 --to=9 --preview` 单独查看第一段转场。

本工程基于 SimCraft 的透视动画模板，保留[原许可](LICENSE.simcraft)。`assets/` 包含本片生成的六幅城市、建筑和街头屏幕贴图。公开版聚焦画面生成，默认无声，不附原片或配乐。导出时可用 `--audio=路径` 指定自备音轨。
