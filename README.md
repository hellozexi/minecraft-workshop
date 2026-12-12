# 方块工坊

在浏览器里预览 Minecraft 方块建筑、查看逐层图和材料表、测试红石信号并导出 Java 1.21.1 数据包。

[打开网站](https://hellozexi.github.io/minecraft-workshop/) · [纯红石计算器](https://hellozexi.github.io/minecraft-workshop/#computer) · [延迟灯](https://hellozexi.github.io/minecraft-workshop/#redstone) · [甘蔗农场](https://hellozexi.github.io/minecraft-workshop/#java-farm)

## 使用自己的 Agent

模板、计算器和导出可直接使用。自由设计支持两种方式。

### 任意对话 Agent

选择「建筑」或「红石装置」，输入需求，点「使用其他 Agent」。将复制的设计指令发给自己的 Agent，粘贴它返回的 JSON，点「校验并加载蓝图」。网页会在浏览器内解析方块指令。历史记录保存在当前浏览器。

### 本机 Codex

在打开网页的电脑上安装 Node.js 22 和 [Codex CLI](https://developers.openai.com/codex/cli/)，并登录自己的账号。[下载源码](https://github.com/hellozexi/minecraft-workshop/archive/refs/heads/main.zip) 并解压，在项目根目录执行以下命令。

```sh
codex login
node server.js
```

保持终端运行。可直接访问 [本机工坊](http://127.0.0.1:18764/)，也可在 GitHub Pages 网页选择「建筑」或「红石装置」并提交描述，在弹出的本机窗口核对并确认当次生成。关闭窗口可取消。浏览器若限制本地弹窗，请从本机地址打开。

每次请求由你电脑上的 Codex CLI 使用自己的账号额度。网站使用只读临时工作目录，生成失败时最多重试一次。GitHub Pages 仅提供静态文件，线上页面无法读取你的本机登录凭据。代码中的连接来源限定为 hellozexi.github.io。自行部署时请同步更新 connect.js 和 connect.html 中的来源。

## 项目和验证

[建造与红石 Skill](skills/minecraft-workshop/SKILL.md) 包含建筑和红石两章。使用 Node.js 内置测试运行器执行 `node --test`。项目无需安装运行时 npm 依赖。

信号预览是简化模拟，活塞运动、物品传输和实际更新时间需在游戏内测试。纯红石计算器每排仅开启一个拉杆，数据包只负责放置。紧凑版另用数据包持续驱动灯屏。具体放置条件见网页导出说明。
