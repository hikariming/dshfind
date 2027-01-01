# dshfind-market

[dshfind.com](https://dshfind.com) 的 DSH 插件市场，装好后 DSH 侧边栏多出一个 **插件市场** 入口，「插件」页里也有 **dshfind 市场** 标签。

- **逛插件**：搜索、分类、排序，卡片直接标出是否兼容你当前的 DSH。
- **AI 找插件**：说出想要的功能，由你在 DSH 里配置的模型从目录里挑；也可以在对话里用 `/find-plugin 想要的功能`，或让 AI 按已装插件推荐。只在你主动点的时候调用，会消耗少量 token。
- **我的插件**：开关、检查更新、全部更新、卸载，还能写备注、分组，整组一起开关。
- **收藏、备份**：收藏喜欢的插件；把插件清单、收藏、备注和分组导出成文件，换电脑时导入恢复。
- **自动选兼容版本**：最新版不支持你的 DSH 时，改选声明兼容的旧版本。
- **升级体检**：选一个 DSH 版本，看已装插件哪些会坏、哪些要更新，并给出功能相近的插件。

安装、更新、卸载都由 DSH 自带的插件管理器执行。从侧边栏安装时，遇到需要运行安装脚本的包会先列出来问你。

## 安装

**桌面版**：打开「插件」页，点「添加插件」，填入 `dshfind-market`。

**命令行（Web 版）**：

```sh
dsh plugin --profile web add dshfind-market
```

需要 DSH 0.3.0-rc.5 或更高版本（低于 0.5）。

## 隐私

- 没有统计和上报，dshfind 收不到你的已装插件清单。
- 收藏、备注和分组只存在本机的 `~/.dsh/dshfind-market/state.json`。
- 「AI 找」会把你的描述和候选插件发给你配置的模型；只有点「AI 猜你喜欢」时，才会附上已装的公开插件名称和简介。
- 「检查更新」通过 DSH 的插件管理器，向你配置的 npm 源查询已装插件（包括不在目录里的）。
- 会读取 `api.dshfind.com`（目录与详情）、`registry.npmjs.org` / `registry.npmmirror.com`（版本信息）和 GitHub 头像。
- 体检只向 npm 查询 dshfind 目录里的公开插件；目录之外的包名（例如公司内部包）不会发出去。

## 局限

兼容结论来自作者声明的版本范围，没有实际运行测试。相似插件按分类与描述匹配，功能不一定相同。

## 致谢

「AI 找插件」先粗筛、再由模型挑选的思路参考了 [dsh-market](https://github.com/dsh-market/dsh-market)（MIT）。

## 开发

```sh
npm install
npm run typecheck && npm test && npm run build
```
