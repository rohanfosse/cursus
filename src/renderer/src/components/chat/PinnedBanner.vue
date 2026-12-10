<script setup lang="ts">
  import { ref, computed } from 'vue'
  import { Pin, PinOff, ChevronDown, Copy, CornerDownRight } from 'lucide-vue-next'
  import { useMessagesStore } from '@/stores/messages'
  import { useAppStore } from '@/stores/app'
  import { useToast } from '@/composables/useToast'
  import { useContextMenu } from '@/composables/useContextMenu'
  import { renderMessageContent } from '@/utils/html'
  import { formatTime } from '@/utils/date'
  import type { Message } from '@/types'
  import ContextMenu, { type ContextMenuItem } from '@/components/ui/ContextMenu.vue'

  const emit = defineEmits<{ (e: 'jump-to', id: number): void }>()

  const store    = useMessagesStore()
  const appStore = useAppStore()
  const { showToast } = useToast()
  const expanded = ref(false)

  const hasPinned = computed(() => store.pinned.length > 0)

  // Message épinglé le plus récent - affiché en aperçu en permanence
  const preview = computed(() => store.pinned[store.pinned.length - 1] ?? null)

  function jump(id: number) {
    emit('jump-to', id)
    expanded.value = false
  }

  const { ctx, open: openCtx, close: closeCtx } = useContextMenu<Message>()
  const ctxItems = computed<ContextMenuItem[]>(() => {
    const m = ctx.value?.target
    if (!m) return []
    const items: ContextMenuItem[] = [
      { label: 'Aller au message', icon: CornerDownRight, action: () => jump(m.id) },
      { label: 'Copier le contenu', icon: Copy, action: async () => {
        await navigator.clipboard.writeText(m.content)
        showToast('Message copié.', 'success')
      } },
    ]
    if (appStore.isTeacher) {
      items.push({ label: 'Désépingler', icon: PinOff, danger: true, separator: true, action: async () => {
        await store.togglePin(m.id, false)
        showToast('Message désépinglé.', 'success')
      } })
    }
    return items
  })
</script>

<template>
  <div v-if="hasPinned" class="pinned-wrap">

    <!-- Barre d'aperçu toujours visible -->
    <div class="pinned-bar">
      <Pin :size="12" class="pinned-bar-icon" />

      <!-- Aperçu du dernier message épinglé - cliquable -->
      <button
        v-if="preview"
        class="pinned-bar-preview"
        :title="`Aller au message de ${preview.author_name}`"
        @click="jump(preview.id)"
        @contextmenu="openCtx($event, preview, true)"
      >
        <span class="pinned-bar-author">{{ preview.author_name }}</span>
        <span class="pinned-bar-sep">·</span>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <span class="pinned-bar-text" v-html="renderMessageContent(preview.content)" />
      </button>

      <!-- Compteur + toggle liste -->
      <button
        v-if="store.pinned.length > 1"
        class="pinned-bar-count"
        :title="expanded ? 'Réduire' : `Voir les ${store.pinned.length} messages épinglés`"
        @click="expanded = !expanded"
      >
        {{ store.pinned.length }} épinglés
        <ChevronDown :size="12" class="pinned-chevron" :class="{ rotated: expanded }" />
      </button>
    </div>

    <!-- Liste dépliable quand plusieurs messages épinglés -->
    <Transition name="pinned-expand">
      <ul v-if="expanded && store.pinned.length > 1" class="pinned-list">
        <li
          v-for="m in store.pinned"
          :key="m.id"
          class="pinned-item"
        >
          <button class="pinned-item-btn" @click="jump(m.id)" @contextmenu="openCtx($event, m, true)">
            <Pin :size="10" class="pinned-item-icon" />
            <div class="pinned-item-body">
              <span class="pinned-item-author">{{ m.author_name }}</span>
              <span class="pinned-item-time">{{ formatTime(m.created_at) }}</span>
              <!-- eslint-disable-next-line vue/no-v-html -->
              <span class="pinned-item-text" v-html="renderMessageContent(m.content)" />
            </div>
          </button>
        </li>
      </ul>
    </Transition>

    <ContextMenu
      v-if="ctx"
      :x="ctx.x"
      :y="ctx.y"
      :items="ctxItems"
      @close="closeCtx"
    />
  </div>
</template>

<style scoped>
/* Bandeau neutre : seule l'epingle porte la couleur d'alerte. */
.pinned-wrap {
  flex-shrink: 0;
  background: var(--bg-main);
  border-bottom: 1px solid var(--border);
}

/* ── Barre d'aperçu ── */
.pinned-bar {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-xs) var(--space-lg) var(--space-xs) 20px;
  min-height: 36px;
}

.pinned-bar-icon {
  color: var(--color-warning);
  flex-shrink: 0;
}

/* Bouton aperçu - prend tout l'espace disponible */
.pinned-bar-preview {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  cursor: pointer;
  font-family: var(--font);
  text-align: left;
  padding: 2px 0;
  border-radius: var(--radius-xs);
}
.pinned-bar-preview:hover .pinned-bar-text { color: var(--text-primary); }
.pinned-bar-preview:focus-visible { outline: none; box-shadow: var(--focus-ring); }

.pinned-bar-author {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  flex-shrink: 0;
}
.pinned-bar-sep {
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}
.pinned-bar-text {
  font-size: 12px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}
.pinned-bar-text :deep(strong) { font-weight: 600; }
.pinned-bar-text :deep(code)   { font-size: .9em; }
.pinned-bar-text :deep(p)      { display: inline; }
.pinned-bar-text :deep(pre), .pinned-bar-text :deep(blockquote) { display: none; }

/* Compteur : un lien discret, pas une pastille */
.pinned-bar-count {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-height: 28px;
  padding: 0 var(--space-sm);
  background: transparent;
  border: none;
  border-radius: var(--radius-xs);
  color: var(--text-muted);
  font-family: var(--font);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  flex-shrink: 0;
}
.pinned-bar-count:hover { background: var(--bg-hover); color: var(--text-primary); }
.pinned-bar-count:focus-visible { outline: none; box-shadow: var(--focus-ring); }

.pinned-chevron { transition: transform var(--motion-fast) var(--ease-out); }
.pinned-chevron.rotated { transform: rotate(-180deg); }

/* ── Liste dépliée ── */
.pinned-expand-enter-active,
.pinned-expand-leave-active {
  transition: max-height var(--motion-base) var(--ease-out), opacity var(--motion-fast) var(--ease-out);
  overflow: hidden;
}
.pinned-expand-enter-from,
.pinned-expand-leave-to  { max-height: 0; opacity: 0; }
.pinned-expand-enter-to,
.pinned-expand-leave-from{ max-height: 260px; opacity: 1; }

.pinned-list {
  list-style: none;
  border-top: 1px solid var(--border);
  padding: var(--space-xs) 0;
  max-height: 260px;
  overflow-y: auto;
}

.pinned-item-btn {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  width: 100%;
  padding: 6px 20px;
  background: transparent;
  border: none;
  cursor: pointer;
  font-family: var(--font);
  text-align: left;
  border-radius: 0;
}
.pinned-item-btn:hover { background: var(--bg-hover); }
.pinned-item-btn:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--accent); }

.pinned-item-icon {
  color: var(--color-warning);
  flex-shrink: 0;
  margin-top: 3px;
}

.pinned-item-body {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
}

.pinned-item-author {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.pinned-item-time {
  font-size: 11px;
  color: var(--text-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.pinned-item-text {
  font-size: 12px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 120px;
}
.pinned-item-text :deep(p) { display: inline; }
.pinned-item-text :deep(pre), .pinned-item-text :deep(blockquote) { display: none; }

@media (prefers-reduced-motion: reduce) {
  .pinned-chevron,
  .pinned-expand-enter-active,
  .pinned-expand-leave-active { transition: none; }
}
</style>
