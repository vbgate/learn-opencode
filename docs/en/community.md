---
title: "Join the Community"
description: "Join the OpenCode community on Discord, GitHub Discussions, and Issues to get help, share workflows and plugins, and contribute to the open-source guide."
---

# Join the Community

<div class="community-hero">
  <p class="community-tagline">Connect with developers using AI to build real products</p>
</div>

For the Chinese-language WeChat groups, see [Join the OpenCode community](../community#wechat).

## Get Connected

<div class="links-section">
  <div class="link-card">
    <span class="link-icon">💬</span>
    <h3>Discord Server</h3>
    <p>Real-time chat, quick help, and casual discussions</p>
    <a href="https://discord.gg/opencode" class="link-button">Join Discord</a>
  </div>
  <div class="link-card">
    <span class="link-icon">💭</span>
    <h3>GitHub Discussions</h3>
    <p>Q&A, feature requests, and in-depth conversations</p>
    <a href="https://github.com/anomalyco/opencode/discussions" class="link-button">View Discussions</a>
  </div>
  <div class="link-card">
    <span class="link-icon">🐛</span>
    <h3>GitHub Issues</h3>
    <p>Report bugs or track existing issues</p>
    <a href="https://github.com/anomalyco/opencode/issues" class="link-button">Open Issues</a>
  </div>
</div>

## What You'll Find

<div class="benefits-grid">
  <div class="benefit-item">
    <span class="benefit-icon">💬</span>
    <h3>Real-time Help</h3>
    <p>Get answers quickly from the community and maintainers</p>
  </div>
  <div class="benefit-item">
    <span class="benefit-icon">📢</span>
    <h3>Latest Updates</h3>
    <p>Be the first to know about new features and releases</p>
  </div>
  <div class="benefit-item">
    <span class="benefit-icon">🎁</span>
    <h3>Resources</h3>
    <p>Prompt templates, config examples, and agent snippets</p>
  </div>
  <div class="benefit-item">
    <span class="benefit-icon">🤝</span>
    <h3>Networking</h3>
    <p>Connect with developers, creators, and AI enthusiasts</p>
  </div>
</div>

## Follow Updates

<a href="https://twitter.com/opencode" class="twitter-button">
  <span>𝕏</span> Follow @opencode on X (Twitter)
</a>

## Contributing

OpenCode is open source and we welcome contributions!

- **Report bugs**: Open an issue with reproduction steps
- **Suggest features**: Start a discussion first
- **Submit PRs**: Check existing issues, fork the repo, and submit

<a href="https://github.com/anomalyco/opencode/blob/main/CONTRIBUTING.md" class="link-button">Read Contributing Guide</a>

## Enterprise Training & Intranet Rollout {#enterprise}

Rolling out OpenCode across an engineering team—including air-gapped intranets, internal AI gateways (LiteLLM / Kong / self-signed CA), centralized `policies`, or team onboarding workshops? Reach out via [GitHub Discussions](https://github.com/vbgate/learn-opencode/discussions) or connect with our maintainers on the [Chinese community & enterprise contact page](/community#enterprise).

## Community Guidelines

<div class="rules-section">

1. **Be respectful**: Treat everyone with kindness and patience
2. **Stay on topic**: Keep discussions related to OpenCode and AI-assisted development
3. **No spam**: Avoid unsolicited promotions or off-topic content
4. **Search first**: Check existing discussions before asking questions
5. **Be constructive**: Provide helpful feedback and actionable suggestions

</div>

<style>
.community-hero {
  text-align: center;
  padding: 2rem 0 1rem;
}

.community-tagline {
  font-size: 1.25rem;
  color: var(--vp-c-text-2);
  margin: 0;
}

.links-section {
  display: flex;
  justify-content: center;
  gap: 2rem;
  padding: 2rem 0;
  flex-wrap: wrap;
}

.link-card {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 2rem;
  text-align: center;
  max-width: 280px;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.link-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.1);
}

.link-icon {
  font-size: 2.5rem;
  display: block;
  margin-bottom: 1rem;
}

.link-card h3 {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
  font-weight: 600;
}

.link-card p {
  margin: 0 0 1.5rem;
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.link-button {
  display: inline-block;
  background: var(--vp-c-brand-1);
  color: white;
  padding: 0.6rem 1.5rem;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.2s ease;
}

.link-button:hover {
  background: var(--vp-c-brand-2);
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

.twitter-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: #000;
  color: white;
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  margin: 1rem 0;
  transition: opacity 0.2s ease;
}

.twitter-button:hover {
  opacity: 0.85;
}

.twitter-button span {
  font-size: 1.25rem;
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
