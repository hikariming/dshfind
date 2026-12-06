/**
 * 安装方式的展示契约。
 *
 * 事实源是 D1 的 plugins.install_* 五列（scripts/probe-install.mjs 探测、
 * scripts/lib/install.mjs 推导）。这里只放「页面与构建期快照共用」的形状，
 * 推导规则一概不重复实现——两边算出不同的命令比没有命令更糟。
 */

/**
 * 安装方式结论：
 * release 有唯一的版本匹配 tarball / npm 已发布用包名装 / git 未发布但源码能跑 /
 * build-required 需自行构建 / not-installable 压根不是插件包。
 */
export type InstallKind =
  | "release"
  | "npm"
  | "git"
  | "build-required"
  | "not-installable";

/**
 * 标在安装命令旁边的版本号：这条命令实际会装到的那个。
 *
 * npm 装法看 npm 的 dist-tags.latest，其余装法看仓库 package.json。
 * 两者经常差一截——作者提交了 0.30.3 却还没发布，npm 上最新仍是 0.30.2。
 * 这个差值同样是发给 DSH 桌面端市场的 revision（server/internal/httpapi/market.go），
 * 桌面端照着它装，所以口径必须是 npm 侧的事实，而不是仓库里的意向。
 */
export function installVersionOf(
  kind: string | null,
  npmVersion: string | null,
  pkgVersion: string | null,
): string | null {
  if (kind === "npm") return npmVersion ?? pkgVersion;
  return pkgVersion;
}
