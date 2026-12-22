# Pass Local 2.0.0

无账号、无数据库的静态密码生成器。目标站点为 https://thinkeeyoung.github.io/pass-local/ ，源自 https://github.com/x695/pass-local 的 a7cd721。发布后请在帮助中核对构建号，首次使用只输入公开样例。

默认 V1 与原页面兼容。已有账号保留 V1。新账号可以在高级设置中选择 V2，每次重新打开页面务必核对版本。切换会清空输入。自由输入可使用任意非空单行盐值，辅助输入用英文竖线拼接系统、账号、版本，版本初始为 1。忘记其中一项就可能无法恢复。生成后立即清空主口令，默认 60 秒清空页面，可选 15、30、60、120 秒。编辑输入会撤销旧结果，开始新一轮输入。转入后台时清空。系统剪贴板可能跨设备同步，需要自行管理。

## 安全边界

主口令强度决定整个体系的安全基础。单个派生密码和对应盐值泄露会增加主口令被猜中的风险。主口令泄露可能影响全部关联账号。金融账户、核心邮箱等高价值账号建议独立管理。GitHub 账号建议开启 [MFA](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/about-two-factor-authentication)。

无法防御已被控制的终端、恶意扩展、键盘记录器或被接管的 GitHub 仓库、部署账号。托管者可替换页面和校验代码。同源其他项目亦需可信。请优先审查并留存可信单文件副本，离线使用。勿在不可信页面输入主口令。应用不会保存输入或上传计算数据，无法保证擦除运行时内存或阻止浏览器保存、截图、输入法记录和剪贴板同步。详见 [安全说明](docs/SECURITY.md)。

## 运行与维护

从仓库上级运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 http://127.0.0.1:8000/pass-local/ 。直接离线打开 [pass-local.html](pass-local.html) 也可使用，受本地文件安全策略限制。只有 HTTPS 或浏览器认可的安全上下文可计算。

- [算法与测试向量](docs/ALGORITHM.md) · [独立恢复](docs/RECOVERY.md) · [离线安装、部署与回退](docs/OFFLINE.md)
- index.html、style.css、app.js 实现原生界面，worker.js 隔离单次计算，crypto.js 只负责派生。V1 使用 Web Crypto，V2 使用本地 WASM。pwa.js 管理安装和状态，sw.js 管理静态缓存。无运行时 CDN、后端、遥测或远程 API。
- 修改源文件后，从仓库根目录运行 `python3 tools/build.py`，提交重新生成的 sw.js 和 pass-local.html。发布前更新帮助内构建号和 CHANGELOG。构建工具仅用 Python 标准库。不要直接修改这两个生成文件。
- 使用 Node.js 20+ 并执行 `python3 tests/vectors.py`。可选安装 argon2-cffi 以独立交叉校验 V2。浏览器测试可在临时目录安装 Playwright 和 Chromium，再通过 NODE_PATH 指向该目录的 node_modules 执行 `node tests/browser.cjs`。测试仅使用公开参数，在本地回环地址创建独立站点。测试依赖不参与生产运行。
