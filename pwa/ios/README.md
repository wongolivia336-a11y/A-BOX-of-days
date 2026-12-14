# 一盒日子 · iPhone 主屏幕

[下载交互预览](https://github.com/wongolivia336-a11y/A-BOX-of-days/raw/main/pwa/A_Box_of_Days_Widget_Preview.html)，在浏览器打开。切换小号和中号，选「小猫的见面礼」后轻点卡片，可以试拆今天的巧克力。预览使用独立的本机示例，网页不会安装原生扩展。

## 两个尺寸

小号显示题签、日期、倒数天数和当日巧克力。中号加上目标月份，实心圆标出目标日，圆点标出同月的今天。到期后，轻点小组件会打开对应的糖纸，纸条需要亲手拆开才能读。

打开 App 的「小小期待」→「主屏幕小组件」，可以手选一件，或交给「自动选择」。自动模式先显示到期未拆的信，再选日期最近的期待。没有日期的奖励、已拆的信、过期的普通倒计时会退出候选列表。空白组件可以直接进入新建页。选择对本机安装的两个尺寸都生效。

## 灵动岛与锁屏实时活动

在「小小期待」→「主屏幕小组件」选定一份期待，再点「显示在灵动岛」。请先确认题签适合出现在锁屏。可在原处点「结束实时活动」。只在手动开启时启动一条活动。更换、删除或拆开相应的信、退出账号时，App 会请求更新或结束活动。

支持灵动岛的 iPhone 上，紧凑视图左边是小糖果，右边是剩余天数或「可拆」。长按可以看到题签和日期，轻点进入对应的盒历。其他支持实时活动的机型可以从锁屏查看。午夜后使用下一天的标记，实际切换时间由系统调度。实时活动按 [Apple 的生命周期规则](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities) 最长持续 8 小时。长时间倒数请用主屏幕小组件。

浏览器里的手机样机可直接点黑色胶囊展开，拖糖纸时展示同步的微型拆纸与进度环。系统实时活动使用原生紧凑、展开和最小视图，App 内的拖动动画留在拆纸页面。

## 在 iPhone 上运行

支持 iOS 17 及更高版本。工程使用 SwiftUI、WidgetKit、ActivityKit 和 WKWebView，没有第三方依赖。请保留仓库里的 `pwa/public` 和 `pwa/ios` 相对位置。

1. 在 Mac 上用 Xcode 16 或更高版本打开 [BoxOfDays.xcodeproj](BoxOfDays.xcodeproj)，选择 BoxOfDays scheme。
2. 在 [Identifiers.xcconfig](Identifiers.xcconfig) 中把 `BOX_BUNDLE_ID` 改为自己团队的唯一标识。App 使用该标识，扩展在后面加 `.widget`。
3. 在两个 target 的 Signing & Capabilities 中选择同一个开发团队。注册并勾选同一个 App Group，名称为 `group.` 加上上一步的标识。团队需要具备 [App Groups 权限](https://developer.apple.com/documentation/xcode/configuring-app-groups)。共享目录不可用时，App 会提示检查配置。
4. 选择已连接的 iPhone，运行 BoxOfDays。先打开 App，新建一份有日期的期待。长按主屏幕空白处，进入添加小组件，搜索「一盒日子」，选小号或中号。
5. 测试时可把日期设为今天，点卡片后上拉四叶草。回到主屏幕后，已拆的信会退出候选列表。

仅编译模拟器版本可在本目录运行以下命令。

```sh
xcodebuild -project BoxOfDays.xcodeproj -scheme BoxOfDays -configuration Debug \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

## 数据与刷新

默认捆绑盒历网页，开箱即用，无需服务器。数据保存在本机 App 的 WKWebView 存储区，删除应用可能丢失本机记录。它和 Safari、独立 HTML 预览各自存储。要使用已有的邮箱账号，在 [App/Info.plist](App/Info.plist) 中把 `BoxSite` 设为已部署、支持小组件的 PWA 根地址（HTTPS），重新构建并登录。两个模式的数据不会自动迁移。远程版需要使用自己的受信站点，电脑上的 127.0.0.1 不能作为手机的服务地址。

App 将未完成的期待编号、题签、日期、糖纸颜色和选中编号写入共享容器。组件不接收纸条、日记、邮箱、密码和会话。题签会显示在主屏幕上，隐私内容请写在纸条里。退出或会话失效时请求清空。远程版拉取其他设备的修改需要打开 App 完成同步。

组件用设备时区的公历日生成接下来 15 天的时间线，不依赖常驻进程。修改或拆开时主动请求更新，主屏实际显示时间由 [WidgetKit 调度](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date)。点击会通过 `boxofdays://wish/编号` 打开 App，App 再检查本地日期与当前记录。
