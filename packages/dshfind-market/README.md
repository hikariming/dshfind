# dshfind-market

[dshfind.com](https://dshfind.com) 的 DSH 插件市场，装好后 DSH 侧边栏多出一个 **插件市场** 入口，「插件」页里也有 **dshfind 市场** 标签。

- **逛插件**：搜索、分类、排序，卡片直接标出是否兼容你当前的 DSH。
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

- 没有统计和上报，不上传已装插件清单。
- 会读取 `api.dshfind.com`（目录与详情）、`registry.npmjs.org` / `registry.npmmirror.com`（版本信息）和 GitHub 头像。
- 体检只向 npm 查询 dshfind 目录里的公开插件；目录之外的包名（例如公司内部包）不会发出去。

## 局限

兼容结论来自作者声明的版本范围，没有实际运行测试。相似插件按分类与描述匹配，功能不一定相同。

## 开发

```sh
npm install
npm run typecheck && npm test && npm run build
```
