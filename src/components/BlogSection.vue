<script setup lang="ts">
import DeepSeaScene from './deep-sea/DeepSeaScene.vue'
import { vArrive } from '../arrive'
import { computed, ref, type ObjectDirective } from 'vue'
import { BLOG_POSTS } from '../data/blog'
import type { ProjectId } from '../config/projects'

const emit = defineEmits<{
  jumpDemo: [id: ProjectId]
}>()

const tags = ['全部', '动效与视觉', 'AI Agent', '三维与渲染', '系统设计'] as const
const activeTag = ref<(typeof tags)[number]>('全部')

const filteredPosts = computed(() =>
  activeTag.value === '全部'
    ? BLOG_POSTS
    : BLOG_POSTS.filter((p) => p.tag === activeTag.value),
)

// Highlight inline technical tokens (CSS vars, APIs, code keywords) safely without v-html
const CODE_TOKEN_RE =
  /(--[a-z0-9-]+|inset 0 1px 0|Transactional Outbox|AntV X6|Electron 33|shedScenery|slowFrames|slowSeconds|Milvus|MCP|Three\.js|class|blur|far|seq|ACK)/g

interface TextSegment {
  text: string
  code: boolean
}

function parseRichText(text: string): TextSegment[] {
  const parts: TextSegment[] = []
  let lastIndex = 0
  for (const match of text.matchAll(CODE_TOKEN_RE)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) {
      parts.push({ text: text.slice(lastIndex, idx), code: false })
    }
    parts.push({ text: match[0], code: true })
    lastIndex = idx + match[0].length
  }
  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), code: false })
  }
  return parts
}

function formatIndex(n: number) {
  return String(n + 1).padStart(2, '0')
}

// A tall folder scrolls to its last line before it sticks beneath the next one.
let folderObserver: ResizeObserver | undefined
const vFolderSize: ObjectDirective<HTMLElement> = {
  mounted(el) {
    if (typeof ResizeObserver === 'undefined') return
    folderObserver ??= new ResizeObserver(entries => {
      for (const entry of entries) {
        const folder = entry.target as HTMLElement
        const height = entry.borderBoxSize?.[0]?.blockSize ?? folder.getBoundingClientRect().height
        folder.style.setProperty('--folder-height', height + 'px')
      }
    })
    folderObserver.observe(el)
  },
  unmounted(el) { folderObserver?.unobserve(el) },
}
</script>

<template>
  <section id="blog" class="pb-section">
    <DeepSeaScene />
    <div v-arrive class="pb-section-head pb-shell">
      <div>
        <span class="pb-kicker">Chapter 05 · Beneath the Glow ／ 微光之下</span>
        <h2 class="pb-title">个人博客与开发手记</h2>
        <p class="pb-sub">
          以杂志目录的方式整理设计笔记与工程复盘，每篇文章均可一键直达对应软件试玩展馆。
        </p>
      </div>

      <div class="blog-tags" role="group" aria-label="博客分类">
        <button
          v-for="t in tags"
          :key="t"
          type="button"
          class="blog-tag-btn"
          :class="{ active: activeTag === t }"
          :aria-pressed="activeTag === t"
          @click="activeTag = t"
        >
          {{ t }}
        </button>
      </div>
    </div>

    <div class="journal-stack">
      <article
        v-for="(post, index) in filteredPosts"
        :key="post.slug"
        class="blog-row"
        :data-tag="post.tag"
        :style="{ '--level': index }"
        v-folder-size
      >
        <div class="folder-sheet">
          <div v-arrive class="folder-tab">
            <span>{{ post.tag }}</span>
            <time :datetime="post.date">{{ post.date }}</time>
          </div>
          <div class="folder-cover">
            <header class="folder-heading">
              <h3>{{ post.title }}</h3>
              <button v-if="post.linkedDemo" type="button" class="folder-jump"
                      @click="emit('jumpDemo', post.linkedDemo)">
                试玩关联软件 <span aria-hidden="true">↗</span>
              </button>
              <a v-else-if="post.slug === 'codeville-cloud-sea-and-shedding'" class="folder-jump"
                 href="#world">前往小镇 <span aria-hidden="true">↗</span></a>
            </header>

            <div class="folder-paper">
              <div class="folder-grid">
                <!-- Left Editorial Archive Rail -->
                <aside class="folder-meta-rail" aria-label="文章档案信息">
                  <div class="rail-issue">NO. {{ formatIndex(index) }}</div>
                  <dl class="rail-meta">
                    <div>
                      <dt>分类</dt>
                      <dd>{{ post.tag }}</dd>
                    </div>
                    <div>
                      <dt>日期</dt>
                      <dd class="mono">{{ post.date }}</dd>
                    </div>
                    <div>
                      <dt>阅读</dt>
                      <dd class="mono">{{ post.readTime }}</dd>
                    </div>
                  </dl>
                  <div class="rail-toc">
                    <span class="rail-toc-title">CONTENTS</span>
                    <ol>
                      <li v-for="(section, sIdx) in post.sections" :key="section.heading">
                        <span class="toc-num">{{ formatIndex(sIdx) }}</span>
                        <span>{{ section.heading }}</span>
                      </li>
                    </ol>
                  </div>
                </aside>

                <!-- Right Refined Article Content -->
                <div class="folder-article">
                  <p class="folder-lead">{{ post.summary }}</p>

                  <div class="folder-passages">
                    <section
                      v-for="(section, sIdx) in post.sections"
                      :key="section.heading"
                      class="folder-passage"
                    >
                      <header class="passage-head">
                        <span class="passage-num">{{ formatIndex(sIdx) }}</span>
                        <h4>{{ section.heading }}</h4>
                      </header>
                      <p class="passage-body">
                        <template v-for="(seg, i) in parseRichText(section.body)" :key="i">
                          <code v-if="seg.code" class="inline-code">{{ seg.text }}</code>
                          <template v-else>{{ seg.text }}</template>
                        </template>
                      </p>
                      <aside v-if="section.callout" class="folder-callout">
                        <span class="callout-label">NOTE · 实践笔记</span>
                        <p class="callout-text">
                          <template v-for="(seg, i) in parseRichText(section.callout)" :key="i">
                            <code v-if="seg.code" class="inline-code">{{ seg.text }}</code>
                            <template v-else>{{ seg.text }}</template>
                          </template>
                        </p>
                      </aside>
                    </section>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
#blog {
  position: relative;
  isolation: isolate;
  background: var(--abyss-entry);
  /* Keep a descent range even for one short folder on a tall display. */
  min-height: 125svh;
  padding-block: clamp(64px, 10svh, 108px) clamp(100px, 22svh, 240px);
}

#blog .pb-section-head {
  --pb-ink: #f4f0e7;
  --pb-muted: #c2d2db;
  margin-bottom: clamp(56px, 10svh, 108px);
}
#blog .pb-kicker { color: #c9d8cd; }
#blog .blog-tag-btn:not(.active) { color: #233342; background: #d5dfe3; }
#blog .blog-tag-btn.active { background: #182435; border-color: #9fabb7; }

@media (max-width: 700px) {
  #blog .pb-section-head { margin-bottom: 112px; }
}

.blog-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.blog-tag-btn {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(35, 33, 32, 0.14);
  background: rgba(255, 255, 255, 0.72);
  color: var(--pb-muted);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: color .2s var(--ease-settle), background-color .2s var(--ease-settle), border-color .2s var(--ease-settle);
}

.blog-tag-btn.active {
  background: #232120;
  border-color: #232120;
  color: #ffffff;
}

.journal-stack {
  --lip: 26px;
  display: grid;
  gap: clamp(28px, 6svh, 68px);
  width: min(1164px, calc(100% - clamp(16px, 4vw, 64px)));
  margin-inline: auto;
  isolation: isolate;
}

.blog-row {
  --cover: #a7cfe1;
  --ink: #1c3947;
  --stack-offset: 0px;
  align-self: start;
  display: flex;
  flex-direction: column;
  min-block-size: clamp(460px, 64svh, 620px);
  position: relative;
  color: var(--ink);
}
.blog-row[data-tag="AI Agent"] { --cover: #c9c3d8; --ink: #3e364e; }
.blog-row[data-tag="三维与渲染"] { --cover: #afd2c4; --ink: #24463b; }
.blog-row[data-tag="系统设计"] { --cover: #e5c796; --ink: #503d24; }

.folder-sheet { display: flex; flex: 1; flex-direction: column; }

.folder-tab {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  width: fit-content;
  height: var(--lip);
  padding: 6px 16px 0 clamp(16px, 3vw, 38px);
  border-radius: 19px 20px 0 0;
  background: var(--cover);
  font-size: 11px;
  font-weight: 650;
}
.folder-tab::after {
  content: '';
  position: absolute;
  left: calc(100% - 1px);
  bottom: 0;
  width: 20px;
  height: 18px;
  background: radial-gradient(ellipse at 100% 0, transparent 68%, var(--cover) 71%);
}
.folder-tab time { font: 11px/1.3 ui-monospace, monospace; opacity: 0.78; }

.folder-cover {
  flex: 1;
  display: flex;
  flex-direction: column;
  border-radius: 0 20px 20px 20px;
  background: var(--cover);
  padding: 0 6px 6px;
  box-shadow: 0 -4px 20px rgba(24, 32, 38, 0.06);
}

.folder-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px clamp(16px, 3vw, 34px) 18px;
}

.folder-heading h3 {
  margin: 0;
  font: 600 clamp(18px, 1.9vw, 25px)/1.38 var(--font-serif);
  letter-spacing: -0.01em;
  text-wrap: pretty;
}

.folder-jump {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  flex: none;
  min-height: 40px;
}
.folder-jump span {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--ink);
  color: #ffffff;
}

.folder-paper {
  flex: 1;
  padding: clamp(28px, 4vw, 52px) clamp(20px, 4.5vw, 56px);
  border-radius: 15px;
  background: #fffdf9;
  color: #2c2a26;
  overflow-wrap: anywhere;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85);
}

.folder-grid {
  width: min(100%, 1040px);
  margin-inline: auto;
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: clamp(28px, 4.5vw, 64px);
  align-items: start;
}

/* ==================== LEFT ARCHIVE RAIL ==================== */
.folder-meta-rail {
  padding-top: 4px;
  border-top: 1px solid rgba(35, 33, 32, 0.1);
}

.rail-issue {
  margin-top: 14px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
  color: color-mix(in srgb, var(--ink) 78%, transparent);
}

.rail-meta {
  margin: 18px 0 0;
  padding: 14px 0;
  border-block: 1px solid rgba(35, 33, 32, 0.08);
  display: grid;
  gap: 8px;
}

.rail-meta > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
}

.rail-meta dt {
  color: #8a847c;
  font-weight: 500;
}

.rail-meta dd {
  margin: 0;
  color: #2c2a26;
  font-weight: 600;
}

.rail-meta dd.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
}

.rail-toc {
  margin-top: 16px;
}

.rail-toc-title {
  display: block;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: #8a847c;
  margin-bottom: 10px;
}

.rail-toc ol {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 8px;
}

.rail-toc li {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
  color: #4f4b45;
}

.toc-num {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  color: color-mix(in srgb, var(--ink) 65%, transparent);
  flex: none;
}

/* ==================== RIGHT REFINED ARTICLE ==================== */
.folder-article {
  min-width: 0;
}

.folder-lead {
  margin: 0;
  padding: 0 0 24px 18px;
  border-left: 2.5px solid var(--cover);
  border-bottom: 1px solid rgba(35, 33, 32, 0.08);
  font: 500 clamp(17px, 1.35vw, 20.5px)/1.75 var(--font-serif);
  color: #1f1e1b;
  letter-spacing: 0.01em;
}

.folder-passages {
  margin-top: 26px;
  display: grid;
  gap: 28px;
}

.passage-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 10px;
}

.passage-num {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 700;
  color: color-mix(in srgb, var(--ink) 60%, transparent);
  letter-spacing: 0.06em;
  flex: none;
}

.folder-passage h4 {
  margin: 0;
  color: var(--ink);
  font-size: clamp(16px, 1.25vw, 18.5px);
  font-weight: 700;
  line-height: 1.4;
}

.passage-body {
  margin: 0;
  font-size: 15px;
  line-height: 1.9;
  color: #3d3a35;
  letter-spacing: 0.015em;
}

.inline-code {
  display: inline-block;
  padding: 0 6px;
  margin-inline: 2px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--cover) 22%, #f4f1ea);
  border: 1px solid color-mix(in srgb, var(--cover) 42%, transparent);
  color: var(--ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.87em;
  line-height: 1.6;
  vertical-align: baseline;
}

.folder-callout {
  margin-top: 16px;
  padding: 14px 18px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--cover) 42%, transparent);
  border-left: 3px solid color-mix(in srgb, var(--ink) 68%, var(--cover));
  background: color-mix(in srgb, var(--cover) 14%, #fffdf9);
}

.callout-label {
  display: inline-block;
  margin-bottom: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: var(--ink);
  opacity: 0.82;
}

.callout-text {
  margin: 0;
  font-size: 13.8px;
  line-height: 1.78;
  color: #3a3833;
}

@media (prefers-reduced-motion: no-preference) {
  .blog-row {
    --stack-offset: calc(var(--level) * var(--lip));
    position: sticky;
    top: min(var(--stack-offset), calc(100svh - var(--folder-height, 100svh)));
  }
  .folder-tab.motion-arrived { animation: file-tab-in 420ms var(--ease-settle) backwards; }
  @supports (animation-timeline: view()) {
    .folder-tab.motion-arrived {
      animation-duration: auto;
      animation-fill-mode: both;
      animation-timeline: view();
      animation-range: entry 0% cover 14%;
    }
  }
  @keyframes file-tab-in {
    from { transform: translateX(-12px); opacity: .72; }
  }
  .folder-jump span { transition: transform .22s var(--ease-settle); }
  .folder-jump:hover span { transform: translate3d(2px, -2px, 0); }
}

/* Pin only the visible sheet during the hand-off. On touch WebKit a stack of
   tall sticky articles can repaint even while the reader is still in the gallery. */
@media (pointer: coarse) and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) and (animation-range: contain 100% exit 100%) {
    .blog-row {
      position: relative;
      top: auto;
      isolation: isolate;
      view-timeline: --folder block;
      view-timeline-inset: var(--stack-offset) 0px;
    }
    .blog-row:not(:last-child) .folder-sheet {
      animation: pass-folder auto linear both;
      animation-timeline: --folder;
      animation-range: contain 100% exit 100%;
    }
    @keyframes pass-folder {
      to { transform: translate3d(0, min(var(--folder-height), calc(100svh - var(--stack-offset))), 0); }
    }
  }
}

@media (max-width: 860px) {
  .folder-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .folder-meta-rail {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 14px;
    border-top: 0;
    border-bottom: 1px solid rgba(35, 33, 32, 0.08);
  }
  .rail-issue {
    margin-top: 0;
    font-size: 20px;
  }
  .rail-meta {
    margin: 0;
    padding: 0;
    border: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
  }
  .rail-toc {
    display: none;
  }
}

@media (max-width: 740px) {
  .folder-heading { align-items: start; gap: 10px; padding: 14px 12px; }
  .folder-jump { flex-direction: column-reverse; gap: 3px; font-size: 10px; min-width: 52px; }
}
</style>
