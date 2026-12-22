# 灾难恢复

**PBKDF2-SHA256，60万次，15字节，UTF-8，标准Base64。**

先判断使用的是 V1 还是 V2。记住主口令、完整盐值和算法版本。请留存本说明、recovery 目录、可信的 pass-local.html 和纸质参数说明。缺失主口令或盐值不能通过项目重置。先用公开样例 demo 和 github.com|alice|1 验证，V1 应输出 ygUAbHaYS9MAIE1HuXbh，V2 应输出 8C1WijdEv5RCAlgr6J/T。

## V1 独立方案

以下文件可单独复制使用。请在可信终端交互输入，关闭录屏、日志、历史转录。不要把真实输入写入命令行、脚本或在线计算器。输出会显示在终端，注意滚屏记录。按 Enter 确认，每次只输入一行。空格、大小写、组合字符必须完全相同，复制时不要带换行或 BOM。终端请启用 UTF-8，Windows 使用支持 Unicode 的控制台。

1. Windows PowerShell 5.1 使用 .NET Framework 4.7.2 或更新版，在仓库根目录执行 `powershell.exe -NoProfile -File .\recovery\v1.ps1`。脚本使用隐藏输入与 SHA256 构造函数，短盐值调用 Windows CNG。不要使用默认 SHA1 构造函数。老系统缺少 API 时改用 Python。
2. PowerShell 7 执行 `pwsh -NoProfile -File ./recovery/v1.ps1`。与 5.1 共用脚本，.NET 6 及以后使用静态 Pbkdf2。非 Windows 旧版 .NET 的短盐值请使用 Python。极长输入可能被终端限制。
3. Python 3 标准库执行 `python3 recovery/v1.py`。核心为 `base64.b64encode(hashlib.pbkdf2_hmac("sha256", master.encode("utf-8"), salt.encode("utf-8"), 600000, 15)).decode("ascii")`。需带 PBKDF2 支持的 Python 和可隐藏输入的终端。
4. Linux 安装 OpenSSL 3 开发头文件、C 编译器。在可信的私有目录运行 `cc recovery/v1.c -o recover -lcrypto && ./recover`。由 libcrypto 的 PKCS5_PBKDF2_HMAC 和 EVP_EncodeBlock 计算。终端规范模式限制为每行最多 4094 字节，长输入请换用单文件。意外中断后可执行 `stty echo` 恢复回显。
5. JavaScript 在可信浏览器打开 pass-local.html，默认 V1。此文件内嵌 Worker、脚本、样式和图标，不需要服务器。部分浏览器限制 file:// 的 Web Crypto、Blob Worker 或剪贴板。自检失败时，可把文件单独放在一个空目录，从该目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开 http://127.0.0.1:8000/pass-local.html 。可脱离界面重建的 Web Crypto 函数如下，输入应来自本地隐藏输入框。

```js
async function v1(master,salt) {
  const e = new TextEncoder()
  const key = await crypto.subtle.importKey('raw',e.encode(master),'PBKDF2',false,['deriveBits'])
  const bits = await crypto.subtle.deriveBits({
    name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:e.encode(salt)
  },key,120)
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
```

## V2 独立恢复

在单文件的高级设置中选 V2。若无副本，请使用标准 Argon2id 库，依照 [算法规范](ALGORITHM.md) 直接生成 15 字节原始输出。不可截取长摘要，也不可使用 PHC 格式字符串。Python 安装可信的 argon2-cffi 后可用以下独立脚本。

```python
import getpass, base64, warnings
from argon2.low_level import hash_secret_raw, Type
warnings.simplefilter('error', getpass.GetPassWarning)
m = getpass.getpass('Master: ').encode('utf-8')
s = getpass.getpass('Salt: ').encode('utf-8')
print(base64.b64encode(hash_secret_raw(m,s,3,65536,1,15,Type.ID,version=19)).decode('ascii'))
```
