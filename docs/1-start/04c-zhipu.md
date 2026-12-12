---
title: 连接 GLM-5
subtitle: 国产最强编程模型，49元/月起
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4c"
duration: 10 分钟
practice: 5 分钟
level: 新手
description: 5 分钟接入 GLM-5，国产模型中文强、响应快、价格香。Pro 套餐支持联网搜索、图像理解等高级能力。
tags:
  - 模型
  - 智谱
  - GLM-5
  - API Key
prerequisite:
  - 1.2 安装
---

# 连接 GLM-5

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/1-start/zhipu-notes.mini.webp" 
     alt="连接 GLM-5 学霸笔记" 
     data-zoom-src="/images/1-start/zhipu-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

> 预计时间：5 分钟

国产模型里谁最值得买？**GLM-5 是目前性价比最高的选择**：

- **中文无敌**：写作、总结、翻译，理解力和表达力都是顶级
- **代码能打**：推理、编程、智能体能力达到开源 SOTA 水平
- **访问稳定**：国内直连，不用翻墙，响应速度快
- **价格真香**：Coding Plan 套餐 **49 元/月起**，比按量付费省太多

### 🎯 GLM-5 核心优势

| 能力 | 说明 |
|------|------|
| 深度推理 | 复杂逻辑分析、多步骤任务规划 |
| 代码生成 | 语法正确、风格统一、可直接运行 |
| 智能体协作 | 支持 Agent 自动调用工具、完成多轮任务 |
| 中文表达 | 写作润色、文档总结、技术翻译 |

**Pro 套餐额外解锁**（强烈推荐）：
- 🌐 **联网搜索**：实时查资料，不用自己找
- 🖼️ **图像/视频理解**：截图丢进去直接问
- 📄 **网页读取**：给链接就能总结内容
- 📦 **开源仓库分析**：直接读 GitHub 代码库

如果你还没看过"API Key 是什么"，建议先回到 [1.4 总览](./04-connect) 把概念弄清楚。

---

## 学完你能做什么

- 获取智谱 AI API Key
- 在 OpenCode 里连接智谱提供商
- 选择 GLM-5 模型并完成第一次对话

---

## 🎒 开始前的准备

- [ ] 完成了 [1.2 安装](./02-install)，能运行 `opencode`
- [ ] 已能访问智谱控制台并拿到 API Key

---

## 跟我做

### 第 1 步：注册并获取 API Key

推荐通过以下链接注册/登录：

- **教程站专属链接（优惠 10%）**：[https://www.bigmodel.cn/glm-coding?ic=PNSI6JU6FP](https://www.bigmodel.cn/glm-coding?ic=PNSI6JU6FP)

> **提示**：
> - 建议选 Pro 套餐，能用 GLM-5 还能解锁联网搜索等高级能力
> - 拿到 Key 后先保存好（不要发群、不要提交到 GitHub）

---

### 第 2 步：在 OpenCode 中连接智谱

启动 OpenCode：

```bash
opencode
```

输入：

```
/connect
```

在提供商列表里搜索并选择：

- `Zhipu AI Coding Plan`

然后粘贴你的 API Key。

---

### 第 3 步：选择 GLM-5 模型

输入：

```
/models
```

选择 `glm-5` 即可。

---

### 第 4 步：发送第一句话（验证成功）

```
你好，请介绍一下你自己
```

能收到回复就说明连接成功。

---

## 检查点 ✅

- [ ] `/models` 里能看到 `glm-5` 模型
- [ ] 发送消息能收到 AI 回复
- [ ] 响应速度快，中文回答流畅自然

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|------|------|
| 没有 `Zhipu AI Coding Plan` 选项 | OpenCode 版本太旧 | 升级：`opencode upgrade` |
| `API key invalid` | Key 格式错误 | 确认是完整的 Key（格式类似 `xxx.xxx`） |
| 响应慢或超时 | 网络波动 | 检查网络，或换个时间段 |

---

## 💡 选购建议

Coding Plan 有三个套餐（连续包月价格）：

| 套餐 | 价格 | 适合谁 |
|------|------|--------|
| Lite | 49 元/月 | 轻度体验 |
| **Pro** | 149 元/月 | 日常主力，性价比最高（推荐） |
| Max | 469 元/月 | 重度用户，用量管饱 |

**强烈建议选 Pro**：
- ✅ 支持 GLM-5 最新旗舰模型
- ✅ 用量足够日常开发
- ✅ 解锁联网搜索、图像理解、开源仓库分析等高级能力
- ✅ 生成速度比 Lite 更快

---

## 下一步

- 回到 [1.4 总览](./04-connect) 选择下一条路线，或进入 [2.1 界面与基础操作](../2-daily/01-interface)
