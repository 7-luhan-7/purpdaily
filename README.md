# PurpDaily · 每日任务

一个紫色极简风格的每日任务 Web App。它只做一件事：管理每天都会重复做的任务。

## 功能

- 添加每日任务
- 勾选今天完成状态
- 第二天自动重新开始，任务保留，完成状态清空
- 编辑 / 删除任务
- 今日进度、连续达标天数、近 7 天完成率
- 纯前端，无登录、无后端、无数据库
- 数据只保存在当前浏览器 `localStorage`
- 支持 PWA，可在手机浏览器里“添加到主屏幕”

## 文件结构

```text
purpdaily/
├── index.html
├── style.css
├── app.js
├── manifest.webmanifest
├── service-worker.js
├── icon.svg
├── LICENSE
└── README.md
```

## 本地预览

最简单：直接双击 `index.html`。

更推荐：在项目目录里运行一个本地静态服务器：

```bash
python3 -m http.server 5173
```

然后打开：

```text
http://localhost:5173
```

## 上传到 GitHub

```bash
git init
git add .
git commit -m "init daily task app"
git branch -M main
git remote add origin https://github.com/你的用户名/purpdaily.git
git push -u origin main
```

## 开启 GitHub Pages

1. 打开 GitHub 仓库
2. 进入 **Settings**
3. 左侧找到 **Pages**
4. Source 选择 **Deploy from a branch**
5. Branch 选择 `main`，目录选择 `/root`
6. 保存后等待部署完成

部署完成后，你会得到一个类似这样的访问地址：

```text
https://你的用户名.github.io/purpdaily/
```

## 修改名字和颜色

- App 名字：改 `index.html` 里的 `PurpDaily`
- 主题颜色：改 `style.css` 里的 `--purple`、`--pink`
- 图标：替换 `icon.svg`

## 隐私说明

这个项目没有服务器，也不会上传任务数据。所有任务和完成记录都保存在当前浏览器里。换电脑、清浏览器缓存、换浏览器后，原来的数据不会自动同步。
