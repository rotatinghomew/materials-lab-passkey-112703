# 班组共享设备的通行密钥领用

移动认证器周转、同步密钥及装样台操作的本地资料以 JSON 保存，全部身份、系统与输入均为合成。资料服务只回放各参与方提供的事实。

需要 Python 3.11。运行 `python3 -m unittest discover -s tests -v` 核对项目资料和本地接入。运行 `python3 replay.py` 启动回放服务，默认监听 `127.0.0.1:8765`。访问 `/streams` 查看资料名称，`/streams/名称` 读取相应资料，`/timeline?through=60` 读取截至演练时刻 60 收到的事件。也可直接读取 `data/` 中的原始文件。

浏览器源使用 Node.js 22、Playwright 1.56.1 和 Chromium，启动命令为 `node browser/virtual.cjs`。可以通过 `LAB_PLAYWRIGHT` 配置 Playwright 的安装路径。

## 资料约定

users 是单位提供的账号档，devices 是保管部门的设备记录。保管号来自保管部门，认证器自身上报的 AAGUID 表示型号或认证器类别，同类设备可有相同 AAGUID。loans 的时间为左闭右开。operations 描述本地操作台需要的业务身份保证。保管端的离线与恢复由 timeline 记录。
本地虚拟认证器使用 Chromium 的 WebAuthn 虚拟设备。browser/virtual.cjs 只单独启动本地浏览器并采集一次登记和一次证明确认的原始协议响应，浏览器关闭后其演练凭据随临时进程销毁。它独立于操作台和保管端。可以用相同的虚拟设备机制对接在本地开发的登记及认证页面。
