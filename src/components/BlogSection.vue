<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { BLOG_POSTS } from '../data/blog'
import { PROJECTS, type ProjectId } from '../config/projects'

const props = defineProps<{ targetSlug?: string }>()
const emit = defineEmits<{ jumpDemo: [id: ProjectId]; town: [] }>()
const page = ref(0)
const post = computed(() => BLOG_POSTS[page.value])
const sheet = ref<HTMLElement>()
const names = BLOG_POSTS.map((p) =>
  p.tag === '系统设计'
    ? '可靠投递'
    : (PROJECTS.find((project) => project.id === p.linkedDemo)?.name ??
      'Codeville'),
)

async function turn(index: number, focus = true) {
  page.value = index
  await nextTick()
  if (!sheet.value) return
  sheet.value.scrollTop = 0
  if (focus) sheet.value.querySelector('h3')?.focus({ preventScroll: true })
}
function locate() {
  const index = BLOG_POSTS.findIndex((p) => p.slug === props.targetSlug)
  void turn(Math.max(0, index), index >= 0)
}
onMounted(locate)
watch(() => props.targetSlug, locate)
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
</script>
<template>
  <header class="archive-title">
    <div>
      <small>02 / JOURNAL</small>
      <h2 id="trial-title">建筑师活页手账</h2>
    </div>
    <span>
      {{ formatIndex(page) }} / {{ formatIndex(BLOG_POSTS.length - 1) }}
    </span>
  </header>
  <div class="notebook">
    <nav class="binding" aria-label="手记目录">
      <button
        v-for="(item, i) in BLOG_POSTS"
        :key="item.slug"
        :aria-current="page === i ? 'page' : undefined"
        :title="item.title"
        @click="turn(i)"
      >
        <small>{{ formatIndex(i) }}</small>
        <span>{{ names[i] }}</span>
        <em>{{ item.tag }}</em>
      </button>
    </nav>
    <article
      ref="sheet"
      class="notebook-page"
      data-paper-scroll
      :data-slug="post.slug"
      tabindex="0"
      aria-label="手记正文"
    >
      <div class="journal-meta">
        <time :datetime="post.date">{{ post.date }}</time>
        <span>{{ post.tag }} · {{ post.readTime }}</span>
      </div>
      <h3 tabindex="-1">{{ post.title }}</h3>
      <p class="lead">{{ post.summary }}</p>
      <section v-for="(part, i) in post.sections" :key="part.heading">
        <h4>
          <small>{{ formatIndex(i) }}</small>
          {{ part.heading }}
        </h4>
        <p>
          <template v-for="(seg, j) in parseRichText(part.body)" :key="j">
            <code v-if="seg.code">{{ seg.text }}</code>
            <template v-else>{{ seg.text }}</template>
          </template>
        </p>
        <aside v-if="part.callout">{{ part.callout }}</aside>
      </section>
      <button
        class="journal-jump"
        v-if="post.linkedDemo"
        @click="emit('jumpDemo', post.linkedDemo)"
      >
        试玩关联软件 ↗
      </button>
      <button class="journal-jump" v-else @click="emit('town')">
        返回小镇 ↗
      </button>
    </article>
  </div>
</template>
<style scoped>
.notebook {
  display: grid;
  grid-template-columns: 135px minmax(0, 1fr);
  min-height: 0;
  flex: 1 1 auto;
  gap: 21px;
}
.binding {
  align-self: start;
  border-top: 1px solid var(--rule);
}
.binding button {
  display: grid;
  grid-template-columns: 23px auto;
  width: 100%;
  text-align: left;
  align-items: baseline;
  padding: 12px 5px;
  border-bottom: 1px solid var(--rule);
  line-height: 1.25;
}
.binding small,
.journal-meta,
h4 small {
  font: 11px/1.5 var(--mono);
}
.binding span {
  font: 18px/1.15 var(--font-serif);
}
.binding em {
  grid-column: 2;
  font-size: 11px;
  font-style: normal;
  margin-top: 3px;
  color: #72685d;
}
.binding [aria-current='page'] {
  color: #9a381e;
  box-shadow: inset 2px 0 #d9532f;
  background: linear-gradient(90deg, #d9532f12, transparent);
}
.notebook-page {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #b2a492 transparent;
  padding: 0 14px 12px 21px;
  border-left: 1px solid var(--rule);
  line-height: 1.8;
  overflow-wrap: anywhere;
}
.journal-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  border-block: 1px solid var(--rule);
  padding: 6px 0;
  color: #685d4e;
}
h3 {
  font: 550 clamp(22px, 1.9vw, 29px)/1.4 var(--font-serif);
  letter-spacing: -0.035em;
  margin: 14px 0;
}
h3:focus:not(:focus-visible) {
  outline: none;
}
.lead {
  font: 16px/1.8 var(--font-serif);
  color: #584e41;
  border-bottom: 1px solid var(--rule);
  padding-bottom: 15px;
}
h4 {
  display: flex;
  align-items: baseline;
  gap: 9px;
  font: 600 17px/1.5 var(--font-serif);
  margin: 18px 0 6px;
}
h4 small {
  color: var(--rust);
  flex: none;
  white-space: nowrap;
}
p {
  margin: 8px 0;
  font-size: 14px;
}
code {
  color: #753d2a;
  font: 0.9em var(--mono);
}
aside {
  font-size: 13px;
  border-left: 2px solid #cba88b;
  padding: 5px 10px;
  color: #594c3f;
  background: #e6dacb55;
}
.journal-jump {
  margin-top: 12px;
  color: var(--rust);
  padding: 7px 0;
  border-bottom: 1px solid;
}
@media (max-width: 780px) {
  .notebook {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .binding {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    width: 100%;
  }
  .binding button {
    display: flex;
    flex-direction: column;
    padding: 5px 4px;
    gap: 2px;
    border-bottom: 1px solid var(--rule);
  }
  .binding [aria-current='page'] {
    box-shadow: inset 0 -2px #d9532f;
  }
  .binding span {
    font-size: 15px;
  }
  .binding em {
    display: none;
  }
  .notebook-page {
    padding: 0 4px 12px 0;
    border: 0;
  }
}
</style>
