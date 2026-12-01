<script setup lang="ts">
import { vArrive } from '../arrive'
import { computed, ref } from 'vue'
import { BLOG_POSTS, type BlogPost } from '../data/blog'
import type { ProjectId } from '../config/projects'

const emit = defineEmits<{
  jumpDemo: [id: ProjectId]
}>()

const tags = ['全部', '动效与视觉', 'AI Agent', '三维与渲染', '系统设计'] as const
const activeTag = ref<(typeof tags)[number]>('全部')
const openPost = ref<BlogPost | null>(null)
const readerOrigin = ref<Record<string, string>>({})

function openReader(post: BlogPost, event: MouseEvent) {
  const card = (event.currentTarget as HTMLElement).getBoundingClientRect()
  readerOrigin.value = {
    '--sheet-x': `${card.left + card.width / 2 - document.documentElement.clientWidth / 2}px`,
    '--sheet-y': `${card.top + card.height / 2 - window.innerHeight / 2}px`,
    '--card-half-height': `${card.height / 2}px`,
    '--card-half-width': `${card.width / 2}px`,
  }
  openPost.value = post
}

const filteredPosts = computed(() =>
  activeTag.value === '全部'
    ? BLOG_POSTS
    : BLOG_POSTS.filter((p) => p.tag === activeTag.value),
)

function openLinkedDemo(id: ProjectId) {
  openPost.value = null
  emit('jumpDemo', id)
}
</script>

<template>
  <section id="blog" class="pb-section pb-shell">
    <div v-arrive class="pb-section-head">
      <div>
        <span class="pb-kicker">03 · Interactive Blog</span>
        <h2 class="pb-title">个人博客与开发手记</h2>
        <p class="pb-sub">
          不只是纯文字文章——每篇手记都可以一键跳转到对应的活体试玩窗口，边读设计思路边上手点。
        </p>
      </div>

      <div class="blog-tags" role="tablist" aria-label="博客分类">
        <button
          v-for="t in tags"
          :key="t"
          type="button"
          class="blog-tag-btn"
          :class="{ active: activeTag === t }"
          @click="activeTag = t"
        >
          {{ t }}
        </button>
      </div>
    </div>

    <div class="blog-grid">
      <article
        v-for="post in filteredPosts"
        :key="post.slug"
        v-arrive
        class="pb-card pb-card-hover blog-card"
        @click="openReader(post, $event)"
      >
        <div class="blog-card-top">
          <span class="blog-pill" :style="{ background: post.accent }">
            {{ post.tag }}
          </span>
          <span class="blog-meta">{{ post.date }} · {{ post.readTime }}</span>
        </div>

        <h3 class="blog-card-title">{{ post.title }}</h3>
        <p class="blog-card-summary">{{ post.summary }}</p>

        <div class="blog-card-foot">
          <button type="button" class="blog-read-link" :aria-label="`阅读手记：${post.title}`">阅读手记 →</button>
          <button
            v-if="post.linkedDemo"
            type="button"
            class="blog-demo-jump"
            @click.stop="emit('jumpDemo', post.linkedDemo)"
          >
            🎮 试玩关联软件
          </button>
        </div>
      </article>
    </div>

    <!-- Article Reader Modal -->
    <div v-if="openPost" class="reader-backdrop" @click.self="openPost = null">
      <div class="reader-modal pb-card pb-animate-in" :style="readerOrigin" role="dialog" aria-modal="true">
        <div class="reader-head">
          <span class="blog-pill" :style="{ background: openPost.accent }">
            {{ openPost.tag }}
          </span>
          <span class="blog-meta">{{ openPost.date }} · {{ openPost.readTime }}</span>
          <button type="button" class="reader-close" @click="openPost = null">✕</button>
        </div>

        <h3 class="reader-title">{{ openPost.title }}</h3>
        <p class="reader-lead">{{ openPost.summary }}</p>

        <div class="reader-body">
          <div v-for="(sec, idx) in openPost.sections" :key="idx" class="reader-sec">
            <h4>{{ sec.heading }}</h4>
            <p>{{ sec.body }}</p>
            <div v-if="sec.callout" class="reader-callout">
              💡 {{ sec.callout }}
            </div>
          </div>
        </div>

        <div class="reader-foot">
          <button
            v-if="openPost.linkedDemo"
            type="button"
            class="pb-btn pb-btn-primary"
            @click="openLinkedDemo(openPost.linkedDemo)"
          >
            🎮 立即去试玩这篇文章里的软件
          </button>
          <button type="button" class="pb-btn" @click="openPost = null">
            关闭阅读
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.blog-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.blog-tag-btn {
  padding: 6px 14px;
  border-radius: 999px;
  border: 2px solid #18181b;
  background: #ffffff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 2px 2px 0 #18181b;
  transition: transform 0.18s var(--ease-bouncy), background 0.2s ease;
}

.blog-tag-btn.active {
  background: var(--pb-indigo);
  color: #ffffff;
}

.blog-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.blog-card {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  cursor: pointer;
}

.blog-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.blog-pill {
  padding: 3px 10px;
  border-radius: 999px;
  border: 1.5px solid #18181b;
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
}

.blog-meta {
  font-size: 12px;
  color: var(--pb-muted);
  font-weight: 600;
}

.blog-card-title {
  margin: 0;
  font-size: 18px;
  line-height: 1.38;
}

.blog-card-summary {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--pb-muted);
}

.blog-card-foot {
  margin-top: auto;
  padding-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.blog-read-link {
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  font-weight: 800;
  color: var(--pb-orange);
}

.blog-demo-jump {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1.5px solid #18181b;
  background: var(--pb-surface-warm);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.reader-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(24, 24, 27, 0.48);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  padding: 16px;
}

.reader-modal {
  width: min(680px, 100%);
  max-height: 86vh;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.reader-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.reader-close {
  margin-left: auto;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid #18181b;
  background: #ffffff;
  font-weight: 800;
  cursor: pointer;
}

.reader-title {
  margin: 0;
  font-size: 22px;
  line-height: 1.3;
}

.reader-lead {
  margin: 0;
  color: var(--pb-muted);
  font-size: 14px;
  line-height: 1.65;
}

.reader-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.reader-sec h4 {
  margin: 0 0 6px;
  font-size: 16px;
}

.reader-sec p {
  margin: 0;
  font-size: 14px;
  line-height: 1.75;
  color: #27272a;
}

.reader-callout {
  margin-top: 10px;
  padding: 12px 14px;
  border-radius: 14px;
  border: 2px solid #18181b;
  background: var(--pb-surface-warm);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.55;
}

.reader-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 8px;
}

@media (max-width: 780px) {
  .blog-grid {
    grid-template-columns: 1fr;
  }
}
</style>
