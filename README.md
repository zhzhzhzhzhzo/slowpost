# 慢递

本应用提供一种不即时交流的方式，把想说的话储存起来，过一会再发给对方。我说两点应用场景，都基于我个人的亲身经历。

## 为什么做「慢递」

当与恋人发生争执，对方明确说了暂时不想与你交流，正在情绪上的他或她频繁的听到消息提示会觉得烦，但是你一直不给他发消息对方会觉得不被关心（我知道这很不理智且有时候很烦人，但人就是这样的）所以为什么不把想说的话整理下来，推敲斟酌用词，把事情讲清楚，再选一个好看的模板，可爱的字体，一起发送给对方？

当另一半正在图书馆为了一场考试紧张自习，这种情况很少有人会屏蔽掉所有人的消息吧，反正我个人即使在工作学习也不会屏蔽掉最亲近的人的消息，但是发消息的的确确又会影响到对方的进度和状态，为了暂时压住爆棚的分享欲，我们只好用这个软件暂时倾诉一下自己的想法和小发现。等到他或她从繁重的课业中走出来，再告诉他这期间我有多爱你。

我的亲身体验源自我的爱人和我的母亲。但关心和陪伴，或者说爱，往往是通用的，生活中一定能找到适用的场景，不是因为我自信，而是因为我经历过。

> 12.8 日对象备战四级不跟我打视频，故有此想法。

## 实机界面

截图来自 Windows 桌面版。联系人使用海莺，聊天内容为演示数据。

| 白天模式 | 夜间模式 | 聊天 | 选择消息 |
| :---: | :---: | :---: | :---: |
| ![白天模式](docs/screenshots/github-v021/gh-home.png) | ![夜间模式](docs/screenshots/github-v021/gh-dark.png) | ![聊天](docs/screenshots/github-v021/gh-chat.png) | ![选择消息](docs/screenshots/github-v021/gh-select.png) |

| 选择字体 | 选择配文 | 编辑文字 |
| :---: | :---: | :---: |
| ![选择字体](docs/screenshots/github-v021/gh-fonts.png) | ![选择配文](docs/screenshots/github-v021/gh-scenes.png) | ![编辑文字](docs/screenshots/github-v021/gh-edit.png) |

### 七套模板的完整导出

以下长图由桌面版实际导出，点击图片可查看原始尺寸。

| 小票 | 胶囊 | 信笺 |
| :---: | :---: | :---: |
| [![小票完整导出](docs/screenshots/github-v021/receipt.png)](docs/screenshots/github-v021/receipt.png) | [![胶囊完整导出](docs/screenshots/github-v021/bubbles.png)](docs/screenshots/github-v021/bubbles.png) | [![信笺完整导出](docs/screenshots/github-v021/postmark.png)](docs/screenshots/github-v021/postmark.png) |

| 车票 | 传呼机 |
| :---: | :---: |
| [![车票完整导出](docs/screenshots/github-v021/ticket.png)](docs/screenshots/github-v021/ticket.png) | [![传呼机完整导出](docs/screenshots/github-v021/pager.png)](docs/screenshots/github-v021/pager.png) |

| 胶片 | 台历 |
| :---: | :---: |
| [![胶片完整导出](docs/screenshots/github-v021/film.png)](docs/screenshots/github-v021/film.png) | [![台历完整导出](docs/screenshots/github-v021/calendar.png)](docs/screenshots/github-v021/calendar.png) |

## 简单的使用方法

闲话少说，接下来说说简单的使用方法。

本软件有着和正常聊天软件一样的界面与逻辑，二级菜单，用过微信、QQ、Telegram、LINE 的都能一秒上手：

1. 右上角手动添加联系人，点进联系人的窗口编辑消息点击发送。
2. 消息会截取系统真实时间，然后带着时间戳发出去。
3. 长按可以选择消息，支持快速选取。
4. 通过软件配置好的几套模板导出一副有设计感的长图，直接导到你的相册/导出目录里。
5. 然后你可以离开这个非即时通讯软件，来到你的即时通讯软件发给对方，让对方小小的感动一下，再等待对方与你的亲密小互动。

## 界面与内置内容

- 设置**白天 / 黑夜**两套界面。
- 内置 **7 种模板**：小票、胶囊、信笺、车票、传呼机、胶片、台历。
- 内置 **6 套字体**，以及一些通用的可以根据场景选择的小留言。
- 一级菜单右侧的**点阵**，代表的是你有多少条消息没有寄出去，点的顺序则是按照 24 点排列的时间，**颜色越浓消息越多**。

---

## 下载与本地运行

- **Windows 桌面版（v0.2.1）**：前往 [Releases](https://github.com/zhzhzhzhzhzo/slowpost/releases/tag/v0.2.1) 下载 `mandi-slowpost-v0.2.1.exe`（纯本地运行，无需账号，不连接聊天服务）。
- **本地开发**：React 19 + TypeScript + Vite + Tauri 2。

```sh
npm ci
npm run dev          # 启动网页版调试
npm run build        # 类型检查与生产构建
npm run desktop:exe  # 编译 Windows 单文件版
```

更多版本记录见 [CHANGELOG.md](CHANGELOG.md)。
