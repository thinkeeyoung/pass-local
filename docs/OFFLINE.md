# 安装、验收与发布

## iPhone 和 iPad

1. 用 Safari 联网打开 https://thinkeeyoung.github.io/pass-local/ 。页面应显示构建 2.0.0 和“已支持离线使用”。
2. 分享 → 添加到主屏幕。如有“作为 Web App 打开”请启用。
3. 从图标联网启动一次，在独立窗口中重新确认“已支持离线使用”。Safari 与独立窗口可能有不同存储。
4. 从多任务切换器关闭应用，打开飞行模式，单独关闭 Wi-Fi。从主屏幕重新启动。
5. 核对样式、图标和 V1 自检。输入 demo 与 github.com|alice|1，生成并显示 ygUAbHaYS9MAIE1HuXbh。高级设置选 V2，重输同样数据，核对 8C1WijdEv5RCAlgr6J/T。
6. 若浏览器数据清理、隐私模式、系统回收缓存或设备内存不足导致失败，恢复联网，关闭所有该站窗口后重开，再次检查。必要时只清除此站点数据后重装。离线包另行留存。

## 静态缓存与更新

相对路径以项目目录为根。Service Worker 的白名单仅匹配同源同路径无查询参数的 GET，目录入口映射到 index.html。预缓存 11 个文件，逐一校验 SHA-256。缓存名包含完整 scope 和构建摘要。仅新版本激活时清理本项目旧缓存。安装失败时旧活动版本继续可用。首次激活通过 clients.claim 接管，新版进入等待时提示。确认更新才清空并重载当前窗口，其他窗口不会被强制刷新。也可关闭所有窗口让浏览器自然激活。尽量先关闭其他窗口，避免同时跨版本使用。状态检查依赖当前控制器、注册和缓存逐文件校验，不依赖网络图标。参见 [Service Worker 生命周期](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)。

## 部署

目标为 thinkeeyoung/pass-local，保持原 x695 仓库不变。在已授权环境从本地开发分支运行 `bash tools/publish.sh`。脚本只处理新公开仓库或匹配本项目历史的公开仓库，拒绝覆盖未知 main、私有库和不同 Pages 来源。需要 GitHub CLI、Node.js、Python、Playwright 及 Chromium。Git bundle 恢复可用 `git clone -b upgrade/offline pass-local.bundle pass-local`，进入目录把 origin 改成目标 HTTPS 地址，并从原始提交创建本地 main。测试后合并并推送，Pages 来源限 main 根目录。遇到组织限制或分支保护请保留限制并通过正常 PR 合并。GitHub Pages 构建可能有延迟，应核对 Pages API 的最新构建提交，再用全新浏览器上下文做上述验收。参考 [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)。

## 回退

在新的回退分支从上一个可信的 PWA 提交恢复站点文件与构建工具，更新帮助中的构建号、版本说明，重新运行构建和回归测试，再合并到 main。不要强推改写历史。刷新时确认更新并重测离线启动。原始 a7cd721 没有 Service Worker，单纯恢复原 HTML 不能替换已安装缓存。如需回到最初算法，优先在当前可信版本选择 V1。若紧急下线，停止使用在线站点，移除主屏幕应用和站点数据，改用已核验的离线副本。无法远程撤销已离线的副本。
