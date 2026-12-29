---
layout: home
title: OpenCode 中文教程
titleTemplate: AI 编程助手实战指南（已更新至 v2.7）
description: OpenCode 中文实战教程（更新至 v2.7.0）。从零基础到进阶，手把手教你用原生 Rust 版 OpenCode Desktop、内置浏览器、Code Mode、/goal、/automation 与多模态写代码、改 Bug、自动化办公，支持 Claude Agent、DeepSeek、智谱、Ollama 等模型。

hero:
  name: OpenCode
  text: 中文实战课
  tagline: 完全免费 · 已全面同步至 v2.7 · 零基础学会用 AI 干实际工作
  actions:
    - theme: brand
      text: 开始学习
      link: /1-start/
    - theme: alt
      text: v2 升级指南
      link: /appendix/migration
    - theme: alt
      text: 场景实战
      link: /4-scenarios/
    - theme: alt
      text: 加入社群
      link: /community

features:
  - icon:
      src: /icons/rocket.svg
    title: 30 分钟快速起步
    details: 一键安装、配置网络、连接模型，30 分钟完成第一次对话
    link: /1-start/
    linkText: 开始安装
  - icon:
      src: /icons/globe.svg
    title: 国内用户友好
    details: 原生支持智谱、DeepSeek、MiniMax 等国产模型，国内直连
    link: /1-start/04-connect
    linkText: 配置国产模型
  - icon:
      src: /icons/heart.svg
    title: 完全免费开源
    details: 课程和工具都开源，学习无门槛，欢迎贡献改进
    link: https://github.com/vbgate/learn-opencode
    linkText: GitHub 仓库
  - icon:
      src: /icons/code.svg
    title: 基于源码解读
    details: 不是瞎编的教程，每个功能都基于 OpenCode 官方源码分析
    link: /changelog/v2.6
    linkText: 查看 v2.6 变更
  - icon:
      src: /icons/files.svg
    title: 多文件上下文
    details: 同时读取整个项目，理解代码关系，不再一个文件一个文件喂
    link: /3-workflow/03-init
    linkText: 项目初始化
  - icon:
      src: /icons/wrench.svg
    title: 深度定制
    details: 自定义 Agent、Skill、命令、主题，打造你的专属 AI 工具
    link: /5-advanced/
    linkText: 进阶手册
---

## 第一次用 OpenCode，先解决哪个问题？

[免费模型 0 配置上手](./1-start/04a-free-models) · [安装失败排查](./1-start/02b-install-troubleshoot) · [比较国内模型费用](./1-start/04k-model-comparison) · [VS Code 扩展](./5-advanced/08a-ide-vscode) · [MCP 基础](./5-advanced/07a-mcp-basics) · [企业内网与 LiteLLM](./5-advanced/11-enterprise) · [排查常见报错](./appendix/troubleshoot)

## OpenCode v2.6 旗舰专题

<div class="learning-paths">
  <a href="/appendix/migration" class="path-card">
    <span class="path-icon">🔄</span>
    <h3>v1 → v2 升级迁移指南</h3>
    <p class="path-duration">必看 · 截至 v2.6.7</p>
    <p class="path-desc">五大核心跃迁、通道隔离升级命令、插件/MCP 破坏性变更避坑与 3 分钟自检</p>
    <span class="path-cta">查看迁移指南 →</span>
  </a>
  <a href="/2-daily/07-desktop-app" class="path-card">
    <span class="path-icon">🖥️</span>
    <h3>Desktop 与内置浏览器</h3>
    <p class="path-duration">2.7 · 25 分钟</p>
    <p class="path-desc">原生 Rust 桌面端与内置浏览器、WebAssembly 网页端、语音听写与 Psychoscript GUI 插件</p>
    <span class="path-cta">进入桌面实战 →</span>
  </a>
  <a href="/3-workflow/04-goal-mode" class="path-card">
    <span class="path-icon">🎯</span>
    <h3>/goal 目标驱动与并发</h3>
    <p class="path-duration">3.4 · 24 分钟</p>
    <p class="path-desc">独立 Reviewer 自动验收、默认后台并发 Subagents 与超时 Shell 自动转后台</p>
    <span class="path-cta">掌握自主推进 →</span>
  </a>
  <a href="/3-workflow/05-automations" class="path-card">
    <span class="path-icon">⏰</span>
    <h3>/automation 自动化</h3>
    <p class="path-duration">3.5 · 26 分钟</p>
    <p class="path-desc">定时、Cron 与 MCP 推送事件触发，搭配零 Token 哨兵脚本 24 小时值守</p>
    <span class="path-cta">搭建自动任务 →</span>
  </a>
</div>

## 选择你的学习路线

<div class="learning-paths">
  <a href="/1-start/" class="path-card">
    <span class="path-icon">🚀</span>
    <h3>完全新手</h3>
    <p class="path-duration">约 3 小时</p>
    <p class="path-desc">完成必修课程（第 1-3 阶段），掌握 OpenCode 核心用法</p>
    <span class="path-cta">开始学习 →</span>
  </a>
  <a href="/4-scenarios/writer-workflow" class="path-card">
    <span class="path-icon">✍️</span>
    <h3>内容创作者</h3>
    <p class="path-duration">约 6-7 小时</p>
    <p class="path-desc">必修 + 内容创作线（A1-A9），建立高效内容生产线</p>
    <span class="path-cta">开始学习 →</span>
  </a>
  <a href="/4-scenarios/coder-daily" class="path-card">
    <span class="path-icon">💻</span>
    <h3>程序员</h3>
    <p class="path-duration">约 5-6 小时</p>
    <p class="path-desc">必修 + 开发专线（B1-B6），用 AI 提升开发效率与团队落地</p>
    <span class="path-cta">开始学习 →</span>
  </a>
  <a href="/4-scenarios/office-files" class="path-card">
    <span class="path-icon">📊</span>
    <h3>效率爱好者</h3>
    <p class="path-duration">约 4-5 小时</p>
    <p class="path-desc">必修 + 效率提升（C1-C4），让 AI 帮你干杂活</p>
    <span class="path-cta">开始学习 →</span>
  </a>
</div>

## 你将获得

<div class="stats-grid">
  <div class="stat-item">
    <span class="stat-number">{{ (stats.wordCount / 10000).toFixed(1) }}万</span>
    <span class="stat-label">教程字数</span>
    <span class="stat-desc">深度详解，干货满满</span>
  </div>
  <div class="stat-item">
    <span class="stat-number">{{ stats.notesCount }}</span>
    <span class="stat-label">学霸笔记</span>
    <span class="stat-desc">每节课精华，一图搞定</span>
  </div>
  <div class="stat-item">
    <span class="stat-number">18</span>
    <span class="stat-label">实战项目</span>
    <span class="stat-desc">每课都有动手练习</span>
  </div>
  <div class="stat-item">
    <span class="stat-number">20+</span>
    <span class="stat-label">Prompt 模板</span>
    <span class="stat-desc">复制即用，拿来就能干活</span>
  </div>
  <div class="stat-item">
    <span class="stat-number">800+</span>
    <span class="stat-label">代码示例</span>
    <span class="stat-desc">手把手教学，看完就会用</span>
  </div>
</div>

<script setup>
import stats from './data/stats.json'
</script>

## 准备好了吗

<div class="final-cta">
  <p class="cta-highlight">以上内容全部免费</p>
  <p class="cta-subtitle">只需要一台电脑和 30 分钟时间</p>
  <a href="/1-start/" class="cta-button">立即开始学习</a>
</div>




