# 密码派生规范

输入是两个单行字符串，按 UTF-8 原样编码，无 BOM 或行尾。不要 trim、转大小写、做 Unicode 规范化、加入随机数、域名前缀、设备、日期或其他字段。辅助输入等价于 site + "|" + login + "|" + counter，版本是原始字符串，01 与 1 不同。字段内竖线不转义，建议避免歧义。输出均为 15 字节直接转标准 Base64，20 个字符，可有 + 和 /，无需等号。不会补足某一类字符，部分网站的强制复杂度要求可能不满足。

|算法|计算|demo 与 github.com\|alice\|1|
|---|---|---|
|V1 默认|PBKDF2-HMAC-SHA256，600000 次，120 bit|ygUAbHaYS9MAIE1HuXbh|
|V2 可选|Argon2id 0x13，65536 KiB，t=3，p=1，15 字节，无 secret 或附加数据|8C1WijdEv5RCAlgr6J/T|

V2 要求盐值至少 8 个 UTF-8 字节。此处采用项目自定参数，格式参考 [RFC 9106](https://www.rfc-editor.org/rfc/rfc9106.html)。两种算法不可互换。设备内存不足、WASM 不可用或自检失败时禁止生成，不自动降级。更改站点密码前先核对旧版本，修改站点密码后记住新版本及盐值。此工具不代替网站的改密流程。

[Web Crypto deriveBits](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits) 用于 V1。V2 使用 npm hash-wasm 4.12.0 的 dist/argon2.umd.min.js，内含 WASM，原样保存为 vendor/argon2.js，MIT 许可见 vendor/LICENSE。文件 SHA-256 为 dcec617a2e1b700fa132d1583a186cb70611113395e869f2dd6cc82b415d3094。更新依赖需重新审查、交叉验证并重新构建。
