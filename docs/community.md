---
title: "加入 OpenCode 中文学习群"
description: "扫码加入 OpenCode 中文学习群，交流安装、模型选择、MCP 和日常工作流。群码失效时可添加微信联系入群。"
---

<script setup>
import GroupInvite from './.vitepress/theme/components/GroupInvite.vue'
</script>

# 加入 OpenCode 中文学习群

普通交流群免费加入，1～10 群选一个就好。可以先看[安装排障](./1-start/02b-install-troubleshoot)、[模型怎么选](./1-start/04k-model-comparison)或 [MCP 连接指南](./5-advanced/07a-mcp-basics)。

## 微信入群 {#wechat}

用微信扫一扫加入群聊。手机上可以保存邀请卡，再从微信「扫一扫」的相册中选择图片。群已满或没有显示群码时，请添加社群联系人。

<div class="qrcode-section">
  <GroupInvite />
  <div class="qrcode-card" id="contact">
    <h3>添加微信联系人</h3>
    <img src="/images/wechat-qrcode.webp" alt="添加社群联系人微信" class="qrcode-image" width="1268" height="1729" decoding="async" fetchpriority="high" />
    <p class="qrcode-hint">备注「OpenCode 安装」「OpenCode 模型」或「OpenCode MCP」，请联系人邀请你入群。</p>
  </div>
</div>

想了解付费答疑，可以查看 [VIP 群说明](#vip)。

## 怎样更快得到帮助？

发一条消息写清系统、`opencode --version` 的输出、你想完成的操作和第一条报错。截图前请遮住密钥、手机号、私人路径与项目内容。

### VIP 深度交流群 {#vip}

需要优先答疑、深入交流工作流或一对一沟通，可以[添加上方微信](#contact)，备注「OpenCode VIP」了解付费群的服务内容与费用。公开教程和普通群继续免费。

### 企业团队内训与内网落地 {#enterprise}

如果你的团队正在推进 OpenCode 私有化部署、内网 AI 网关接入（LiteLLM / Kong / 自签 CA）、权限安全策略或全员 AI 编程工作流培训，可以[添加上方微信](#contact)，备注「OpenCode 企业落地」交流具体需求与可行方案。

## 公众号与 QQ 群

<div class="qrcode-section">
  <div class="qrcode-card">
    <h3>公众号</h3>
    <img src="/images/official-account.webp" alt="公众号二维码" class="qrcode-image" width="1000" height="1000" decoding="async" loading="lazy" />
    <p class="qrcode-hint">接收教程更新和实践案例</p>
  </div>
  <div class="qrcode-card">
    <h3>QQ 群</h3>
    <img src="/images/qq-group-qrcode.webp" alt="QQ 群二维码" class="qrcode-image" width="1541" height="2740" decoding="async" loading="lazy" />
    <p class="qrcode-hint">用 QQ 扫码参与讨论</p>
  </div>
</div>

## 群里有什么

<div class="benefits-grid">
  <div class="benefit-item">
    <span class="benefit-icon">💬</span>
    <h3>实时答疑</h3>
    <p>遇到问题随时问，群友和作者都会帮你</p>
  </div>
  <div class="benefit-item">
    <span class="benefit-icon">📢</span>
    <h3>第一时间更新</h3>
    <p>新课程、新功能、版本更新，群里第一时间通知</p>
  </div>
  <div class="benefit-item">
    <span class="benefit-icon">🎁</span>
    <h3>独家资源</h3>
    <p>Prompt 模板、配置文件、Agent 示例，群内共享</p>
  </div>
  <div class="benefit-item">
    <span class="benefit-icon">🤝</span>
    <h3>同路人交流</h3>
    <p>创作者、程序员、效率爱好者，找到你的圈子</p>
  </div>
</div>

## 群规

<div class="rules-section">

1. **友善交流**：尊重每一位群友，禁止人身攻击
2. **主题相关**：讨论 OpenCode、AI 编程、效率工具相关话题
3. **禁止广告**：未经允许禁止发布任何广告、推广内容
4. **禁止伸手党**：先看教程，带着具体问题来问
5. **保护隐私**：禁止公开他人个人信息

</div>

<style>
.qrcode-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr));
  gap: 1rem;
  padding: 0.5rem 0;
  max-width: 800px;
  margin: 0 auto;
}

@media (max-width: 640px) {
  .qrcode-section {
    grid-template-columns: 1fr;
    max-width: 320px;
  }
}

.qrcode-card {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 1.25rem;
  text-align: center;
  width: 100%;
  max-width: 350px;
  justify-self: center;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.qrcode-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.1);
}

.qrcode-card h3 {
  margin: 0 0 1rem;
  font-size: 1.05rem;
}

.qrcode-image {
  display: block;
  margin: 0 auto;
  width: min(100%, 240px);
  height: auto;
  border-radius: 8px;
}

.qrcode-hint {
  margin-top: 1rem;
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.benefits-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
  margin: 2rem 0;
}

@media (max-width: 640px) {
  .benefits-grid {
    grid-template-columns: 1fr;
  }
}

.benefit-item {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 1.5rem;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.benefit-item:hover {
  transform: translateY(-2px);
  border-color: var(--vp-c-brand-1);
}

.benefit-icon {
  font-size: 2rem;
  display: block;
  margin-bottom: 0.75rem;
}

.benefit-item h3 {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
  font-weight: 600;
}

.benefit-item p {
  margin: 0;
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.rules-section {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 1.5rem 2rem;
  margin: 1.5rem 0;
}

.rules-section ol {
  margin: 0;
  padding-left: 1.25rem;
}

.rules-section li {
  margin: 0.75rem 0;
  line-height: 1.6;
}

.rules-section strong {
  color: var(--vp-c-brand-1);
}
</style>
