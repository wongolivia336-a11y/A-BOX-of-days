# 一盒日子 · A Box of Days

手绘巧克力日历。PWA 版本提供邮箱账号、真实日期、可持久保存的记录，以及离线编辑和恢复同步。

## iPhone 主屏幕倒计时

[下载小组件交互预览](https://github.com/wongolivia336-a11y/A-BOX-of-days/raw/main/pwa/A_Box_of_Days_Widget_Preview.html) · [WidgetKit 工程与安装说明](pwa/ios/README.md)

小号看还剩几天，中号看目标月历。到那一天，点主屏幕上的巧克力，亲手拆开留给自己的纸条。浏览器可以切换尺寸和期待，真实主屏幕组件需要安装 iOS 版。

预览上方的灵动岛可以展开查看倒数，迷你糖果会跟随拆纸动作。iPhone 版可在「小小期待」里的「主屏幕小组件」手动开启灵动岛与锁屏实时活动。

## 给未来的巧克力

[下载单文件预览](https://github.com/wongolivia336-a11y/A-BOX-of-days/raw/main/pwa/A_Box_of_Days_Letters_Preview.html)，用浏览器打开。点「小猫的见面礼」，按住糖纸上的金色四叶草往上拉。松开得早，糖纸会折回去。也可以轻点拆开。

选择盒历里未来的一天，写好题签和纸条，再挑一张糖纸。盒历会显示还有多少天。到了当地日期，亲手拆开那颗巧克力，才会读到当时写给自己的话。错过当天也可以补拆。

预览的记录只保存在当前浏览器。使用邮箱账号和跨设备同步请运行 [PWA](pwa/README.md)。[插画说明](pwa/ARTWORK.md) 收录了彩铅巧克力的创作提示词。

## 花园版（早期预览）

[下载花园版 HTML 预览](https://github.com/wongolivia336-a11y/A-BOX-of-days/raw/main/pwa/A_Box_of_Days_Garden_Preview.html)，用浏览器打开就能试玩开盒、拆糖纸和记录心情。单文件预览的数据保存在当前浏览器。使用账号和跨设备同步请运行 [PWA](pwa/README.md)。

## 项目

- [PWA 应用与后端](pwa/README.md)：本机启动、安装与 HTTPS 部署说明。
- `index.html`, `styles.css`, `app.js`, `assets/`：V5 原型源码。
- `A_Box_of_Days_Naive_V5_Preview.html`：V5 单文件预览。
- `A_Box_of_Days_Naive_V4_Preview.html`：V4 单文件预览。

PWA 的服务需要 Node 24 与持久化数据库。公网访问、邮箱验证和跨设备同步需要按 PWA 文档配置 HTTPS 主机和邮件服务。
