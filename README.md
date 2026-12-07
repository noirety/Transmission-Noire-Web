# Transmission-Noire-Web

## 关于

Transmission-Noire-Web 是 Transmission 的第三方 Web 界面，提供桌面和移动端布局。将构建产物交给 Transmission 托管后，可以继续使用原有的 Web 地址和登录设置。前端通过同源 RPC 管理任务，下载、做种和数据存储由 Transmission 处理。

推荐使用 Transmission 4.1.x。前端要求 RPC 版本 15 或更高，部分功能取决于服务器版本。

## 技术栈

- React 18 与 Vite 7
- Ant Design 5（桌面端）与 Ant Design Mobile 5（移动端）
- CSS Modules 与 i18next（简体中文、英文）
- Transmission RPC，兼容旧版 RPC 与 4.1 系列的 JSON-RPC 2.0

## 预览

**桌面端 · 浅色主题**

![Transmission-Noire-Web 桌面端任务列表，显示状态、标签、Tracker 和传输统计](docs/screenshots/desktop.png)

**移动端 · 浅色主题**

<img src="docs/screenshots/mobile.png" width="320" alt="Transmission-Noire-Web 移动端任务列表，显示进度、速率和底部导航">

以上截图使用演示数据。

## 功能

- **任务浏览** · 按名称搜索，按状态、标签和 Tracker 筛选，支持排序和多选。桌面表格支持分页和调整列宽。
- **批量添加** · 一次添加多个磁力链接、种子 URL 或 `.torrent` 文件，设置保存位置和标签，并查看逐项结果。
- **任务操作** · 开始、暂停、校验、重新汇报、调整队列、重命名、移动保存位置及移除任务。
- **任务详情** · 查看传输概况和节点，管理 Tracker、文件下载优先级及单个任务的传输选项。
- **设置与监控** · 编辑服务器设置、常规与临时限速及时间表，查看端口检测和剩余空间。支持下载目录预设与 Tracker 别名。
- **界面偏好** · 自动选择桌面或移动端，也可以手动切换。支持浅色与深色主题、简体中文与英文。

## 快速开始

在装有 Docker Compose、`wget` 和 `unzip` 的主机上，进入部署目录，下载并解压预构建包。 [Releases](https://github.com/noirety/Transmission-Noire-Web/releases)

```sh
wget https://github.com/noirety/Transmission-Noire-Web/releases/latest/download/transmission-noire-web.zip
unzip transmission-noire-web.zip
```

把下面的配置保存为 `docker-compose.yml`，与解压得到的 `transmission-noire-web/` 目录放在同一级。

```yaml
services:
  transmission:
    image: linuxserver/transmission:4.1.4
    restart: unless-stopped
    environment:
      PUID: "1000"
      PGID: "1000"
      TZ: Asia/Shanghai
      USER: "your-username"
      PASS: "replace-with-a-strong-password"
      PEERPORT: "51413"
      TRANSMISSION_WEB_HOME: /transmission-noire-web
    ports:
      - "9091:9091"
      - "51413:51413/tcp"
      - "51413:51413/udp"
    volumes:
      - ./config:/config
      - ./downloads:/downloads
      - ./watch:/watch
      - ./transmission-noire-web:/transmission-noire-web:ro
```

将 `USER` 和 `PASS` 换成自己的 Web 登录账号和密码。密码中的 `$` 在 Compose 文件里写成 `$$`。按宿主机目录所有者调整 `PUID` 和 `PGID`。

```sh
docker compose -f docker-compose.yml up -d
```

打开 `http://服务器地址:9091/transmission/web/`。界面里指定保存位置时使用容器内的路径，例如 `/downloads`。已有容器可把解压后的目录挂载到 `/transmission-noire-web`，并将 `TRANSMISSION_WEB_HOME` 设为同一路径。

## 开发指南

本地开发和源码构建需要 Node.js 22.12+ 或 24。

```sh
npm ci
npm run dev
```

打开 Vite 输出的本地地址。开发与预览服务器默认把 `/transmission/rpc` 转发到 `http://127.0.0.1:9091`。连接其他实例时，将下方配置保存到项目根目录的 `.env.local`，并填入实际的 Transmission 服务地址。

```dotenv
TRANSMISSION_ORIGIN=http://nas.example:9091
```

生产环境使用自定义 RPC 路径时，可在构建前设置 `VITE_RPC_PATH`（例如 `/custom/rpc`），同时在反向代理上转发该路径。以 `VITE_` 开头的变量会进入浏览器端构建产物，请将凭据保存在 Transmission 或反向代理的配置中。

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run build` | 构建静态文件到 `dist/` |

| 路径 | 用途 |
| --- | --- |
| `src/desktop/` | 桌面端界面 |
| `src/mobile/` | 移动端界面 |
| `src/common/` | RPC、工作区、种子操作、设置与国际化 |
| `docs/screenshots/` | 项目预览截图 |

新增界面文案时，在两份词库中使用相同的键与插值参数。组件通过 `useWorkspace()` 获取 `t`，例如 `t('common.save')`。 [中文词库](src/common/i18n/locales/zh.json) · [英文词库](src/common/i18n/locales/en.json)

### 上游文档

- [Transmission Web 界面](https://github.com/transmission/transmission/blob/4.1.4/docs/Web-Interface.md)
- [Transmission 配置文件](https://github.com/transmission/transmission/blob/4.1.4/docs/Editing-Configuration-Files.md)
- [Transmission RPC 规范](https://github.com/transmission/transmission/blob/4.1.4/docs/rpc-spec.md)
