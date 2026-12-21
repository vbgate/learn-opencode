---
title: "OpenCode 接入 DeepSeek Flash 和 V4 Pro"
subtitle: "验证按量 API 连接和实际用量"
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4b"
duration: 10 分钟
practice: 5 分钟
level: 新手
description: 获取 DeepSeek API Key，并在 OpenCode 中完成第一次对话。
tags:
  - 模型
  - DeepSeek
  - API Key
prerequisite:
  - 1.2 安装
---

# OpenCode 接入 DeepSeek Flash 和 V4 Pro

> 预计时间：5-10 分钟

这条路线使用 DeepSeek API Key 按量计费。如果只想免费体验，请先看[内置免费模型](./04a-free-models)。

如果你还没看过“API Key 是什么”，建议先回到 [1.4 总览](./04-connect) 把概念弄清楚，再继续。

---

## 学完你能做什么

- 获取 DeepSeek API Key
- 在 OpenCode 里连接 DeepSeek
- 发送第一句话并收到回复

---

## 🎒 开始前的准备

- [ ] 完成了 [1.2 安装](./02-install)，能运行 `opencode`
- [ ] 已能访问 `https://platform.deepseek.com`

---

## 跟我做

### 第 1 步：注册 DeepSeek 账号

访问 [DeepSeek 开放平台](https://platform.deepseek.com)。

点击右上角的“登录/注册”，按提示用手机号/邮箱注册并登录。

---

### 第 2 步：获取 API Key

在控制台打开 [API Keys 页面](https://platform.deepseek.com/api_keys)。

创建一个新的 Key，并**立刻复制保存**。

::: warning 只显示一次！
很多平台的 Key 只会显示一次。关掉窗口后就看不到完整 Key 了。

请立刻复制到安全的地方（密码管理器/备忘录），不要发群、不要截图、不要提交到 GitHub。
:::

---

<AdInArticle />

### 第 3 步　核对 API 余额

先看控制台中的可用余额和[官方单价](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)。缓存命中和调用时段都可能影响费用。可先按[模型费用对比](./04k-model-comparison)估算，再决定充值金额。

---

### 第 4 步：在 OpenCode 中连接 DeepSeek

启动 OpenCode：

```bash
opencode
```

在输入框输入：

```text
/connect
```

在提供商列表里选择 `DeepSeek`，然后粘贴你的 API Key。

连接后输入 `/models`，在 `DeepSeek` 下选择模型。[OpenCode v2.6.6 模型目录](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/models-dev/snapshot.txt)收录了 `deepseek/deepseek-flash` 和 `deepseek/deepseek-v4-pro`。在系统终端运行 `opencode models` 可以核对当前完整 ID。以 `opencode/` 开头的模型来自另一入口。

---

### 第 5 步：发送第一句话（验证成功）

在输入框输入：

```text
你好，请介绍一下你自己
```

这次请求可能产生费用。收到回复后，再核对当前模型和 DeepSeek 控制台中的用量。

::: info 💡 环境变量自动检测
如果你已经在系统环境变量里设置了 `DEEPSEEK_API_KEY`，OpenCode 启动时会自动识别并启用 DeepSeek 提供商，不需要运行 `/connect` 或编辑配置文件。输入 `/models` 即可看到 DeepSeek 的模型列表。
:::

---

## 检查点 ✅

- [ ] 发送消息能收到 AI 回复
- [ ] 没有报错（如 `API key invalid` / `insufficient balance` / `connection timeout`）

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|------|------|
| `API key invalid` | Key 复制错了或有空格 | 重新复制，确保没有多余空格 |
| `insufficient balance` | 余额不足 | 去控制台充值 |
| `connection timeout` | 网络波动 | 稍等一会再试 |

---

## 下一步

- 回到 [1.4 总览](./04-connect) 选择下一条路线，或进入 [2.1 界面与基础操作](../2-daily/01-interface)

::: tip 遇到问题？
[加入社群](../community)求助时，只提供 OpenCode 版本、模型 ID 和脱敏后的错误摘要。不要发送 API Key 或请求头。
:::
