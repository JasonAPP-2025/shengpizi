# 生僻字速查表 PWA

121 条生僻字速查（二叠字 / 三叠字 / 四叠字 / 歌词字词 / 易错读音 / 人名地名 / 趣味探源），支持关键字、类别与无声调拼音检索，可安装到桌面并离线使用。

**线上地址**：https://jasonapp-2025.github.io/shengpizi/

## 自动更新与一键部署

- 回到前台时页面后台检查 `sw.js` 是否有新版本；发现新版本在底部弹出「发现新版本 · 立即更新」横幅，点击后才激活新 SW 并刷新
- 一键部署：双击项目根目录 `deploy.bat`（先跑 `test\filter.test.mjs`，再调用共用部署脚本发布到 `shengpizi`）
- 说明：`manifest` 里的图标 / 主屏名称 / 主题色由 iOS 缓存，修改这些仍需重新添加到主屏幕；页面内容更新不受影响

## 快速启动

> Service Worker（离线与安装能力）需要 `http://localhost` 或 HTTPS，直接双击 `index.html`（`file://`）无法注册。

方式一：双击 `启动.cmd`（Windows，自动起本地服务并打开浏览器）。

方式二：命令行

```bash
cd shengpizi-pwa
python -m http.server 8765 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8765/
```

首次打开后，地址栏会出现「安装」图标，或点击页面右上角「安装到桌面」。

## 功能

- **关键字检索**：匹配汉字 / 词语、拼音（带声调或无声调均可，`lǚ` 可输入 `lv` 或 `lu`）、拼音首字母（如 `qqjl` → 茕茕孑立）、释义全文、类别名。
- **多关键字**：空格分隔按 AND 组合，例如 `huo yan` → 火炎焱燚。
- **类别筛选**：顶部类别标签，与关键字组合生效；标签上的数字随关键字实时收敛。
- **命中高亮**：命中的文字在汉字、拼音、释义中高亮显示（无声调拼音命中也支持）。
- **快捷键**：`/` 聚焦搜索框；`Esc` 清空关键字，再按一次回到「全部」类别；`Enter` 立即筛选。
- **打印**：点击「打印」或 `Ctrl+P`，自动隐藏筛选栏、表头逐页重复、行内不分页，黑白配色（A4 纵向约 6 页）。
- **离线**：Service Worker 预缓存全部静态资源（11 项），断网可正常打开与筛选。
- **移动端**：屏幕宽度 ≤ 680px 时自动切换为卡片式列表。

## 目录结构

```
shengpizi-pwa/
├─ index.html              页面骨架
├─ styles.css              响应式、手机卡片、打印样式
├─ core.js                 检索核心（去声调、首字母、过滤、高亮；浏览器 / Node 共用）
├─ app.js                  页面交互、类别标签、安装提示、Service Worker 注册
├─ data.js                 121 条数据（window.SPZ_DATA）
├─ manifest.webmanifest    PWA 清单
├─ sw.js                   Service Worker（预缓存 + 导航网络优先 + 静态资源 SWR）
├─ icons/                  icon.svg、icon-192.png、icon-512.png、icon-maskable-512.png
├─ tools/make_icons.py     重新生成 PNG 图标（需 Pillow）
├─ test/filter.test.mjs    检索核心单元测试
└─ 启动.cmd                 本地一键启动
```

## 自测

```bash
node test/filter.test.mjs     # 15 项单元测试
```

浏览器端验证项：首屏 121 行、关键字/类别/组合筛选、无声调拼音与首字母、空态与重置、高亮、Service Worker 激活并缓存 11 项资源、断网刷新仍可用。

## 更新数据

修改上级目录 `生僻字速查表.md` 后，重新生成 `data.js`（保持 `no / cat / word / pinyin / meaning` 字段），并把 `sw.js` 中的 `CACHE_VERSION` 加一，已安装的客户端会在下次打开时自动更新。
