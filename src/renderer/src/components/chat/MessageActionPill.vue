<script setup lang="ts">
/**
 * MessageActionPill : barre d'actions flottante au survol d'un message.
 *
 * Contenu du menu ··· : uniquement les actions qui ne sont PAS deja dans la
 * barre directe (copy/copy-link/dm/edit/report/delete). Eviter les doublons
 * Reply/Pin qui ont leur bouton direct.
 *
 * A11y :
 * - role="toolbar" sur la barre
 * - aria-haspopup + aria-expanded sur picker et menu
 * - aria-pressed sur pin et bookmark (toggle state)
 * - Menu ··· : navigation clavier (ESC, fleches, Home, End, Tab ferme)
 * - Focus restaure sur le bouton au close
 * - Click-outside ferme menu et picker
 */
import { onMounted, onBeforeUnmount, ref, watch, nextTick } from 'vue'
import {
  Pin, PinOff, MoreHorizontal, Copy, Link2, Trash2, Pencil,
  SmilePlus, Bookmark, BookmarkCheck, Reply, AlertTriangle, MessageCircle,
  Forward,
} from 'lucide-vue-next'
import EmojiPicker from '@/components/ui/EmojiPicker.vue'
import { useAppStore } from '@/stores/app'

interface QuickReact { readonly type: string; readonly emoji: string }
interface Props {
  quickReacts: readonly QuickReact[]
  isPinned: boolean
  isBookmarked: boolean
  canEdit: boolean
  canDelete: boolean
  canReport: boolean
  canDmAuthor: boolean
  showPicker: boolean
  showMenu: boolean
  /** Types de reactions deja posees par l'utilisateur sur ce message
   *  (pour etat "reacted" sur les chips quick-react, inspire Discord). */
  myReactedTypes?: ReadonlySet<string>
}
const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:showPicker', v: boolean): void
  (e: 'update:showMenu', v: boolean): void
  (e: 'reply'): void
  (e: 'quick-react', type: string): void
  (e: 'pick-emoji', emoji: string): void
  (e: 'toggle-pin'): void
  (e: 'toggle-bookmark'): void
  (e: 'copy'): void
  (e: 'copy-link'): void
  (e: 'dm-author'): void
  (e: 'edit'): void
  (e: 'delete'): void
  (e: 'report'): void
  (e: 'forward'): void
}>()

const appStore = useAppStore()

const menuRef = ref<HTMLElement | null>(null)
const menuBtnRef = ref<HTMLButtonElement | null>(null)

// Quand le menu s'ouvre, focus le premier item (continuite clavier).
watch(() => props.showMenu, async (open) => {
  if (open) {
    await nextTick()
    const items = menuItemEls()
    items[0]?.focus()
  }
})

function menuItemEls(): HTMLButtonElement[] {
  return Array.from(menuRef.value?.querySelectorAll<HTMLButtonElement>('.msg-menu-item') ?? [])
}

function closeMenu() {
  emit('update:showMenu', false)
  // Restaure le focus sur le bouton qui a ouvert le menu.
  menuBtnRef.value?.focus()
}

function onMenuKeydown(e: KeyboardEvent) {
  const items = menuItemEls()
  if (!items.length) return
  const active = document.activeElement as HTMLElement | null
  const currentIdx = items.findIndex(el => el === active)

  switch (e.key) {
    case 'Escape':
      e.preventDefault()
      closeMenu()
      break
    case 'ArrowDown':
      e.preventDefault()
      items[(currentIdx + 1) % items.length].focus()
      break
    case 'ArrowUp':
      e.preventDefault()
      items[(currentIdx - 1 + items.length) % items.length].focus()
      break
    case 'Home':
      e.preventDefault()
      items[0].focus()
      break
    case 'End':
      e.preventDefault()
      items[items.length - 1].focus()
      break
    case 'Tab':
      // Tab ferme le menu et laisse le focus aller au composant suivant
      // — comportement attendu pour un menu popup (pas un trap).
      closeMenu()
      break
  }
}

// Click-outside : ferme menu ou picker quand on clique en dehors.
function onGlobalClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null
  if (!target) return
  if (props.showMenu && !target.closest('.pill-menu-wrap')) {
    emit('update:showMenu', false)
  }
  if (props.showPicker && !target.closest('.pill-picker-wrap')) {
    emit('update:showPicker', false)
  }
}

onMounted(() => {
  document.addEventListener('click', onGlobalClick)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onGlobalClick)
})
</script>

<template>
  <!-- Ordre aligne sur Slack : [emojis rapides] → [ajouter reaction] → [repondre]
       → [transferer] → [bookmark] → [···]. Pin est deplace dans le menu ···
       pour garder la pill directe minimale comme dans Slack. -->
  <div class="msg-action-pill" role="toolbar" aria-label="Actions du message">
    <button
      v-for="r in quickReacts"
      :key="r.type"
      class="pill-btn pill-emoji-btn"
      :class="{ 'pill-emoji-btn--reacted': myReactedTypes?.has(r.type) }"
      :title="`Réagir avec ${r.emoji}`"
      :aria-label="`Réagir avec ${r.emoji}`"
      :aria-pressed="myReactedTypes?.has(r.type) ?? false"
      @click.stop="$emit('quick-react', r.type)"
    >{{ r.emoji }}</button>

    <div class="pill-picker-wrap">
      <button
        class="pill-btn"
        title="Ajouter une réaction"
        aria-label="Ouvrir le sélecteur de réactions"
        aria-haspopup="dialog"
        :aria-expanded="showPicker"
        @click.stop="$emit('update:showPicker', !showPicker)"
      >
        <SmilePlus :size="14" aria-hidden="true" />
      </button>
      <div v-if="showPicker" class="full-picker-pos" @click.stop>
        <EmojiPicker @pick="(e: string) => $emit('pick-emoji', e)" />
      </div>
    </div>

    <button
      class="pill-btn"
      title="Répondre"
      aria-label="Répondre au message"
      @click.stop="$emit('reply')"
    >
      <Reply :size="14" aria-hidden="true" />
    </button>

    <button
      class="pill-btn"
      title="Transférer"
      aria-label="Transférer le message"
      @click.stop="$emit('forward')"
    >
      <Forward :size="14" aria-hidden="true" />
    </button>

    <button
      class="pill-btn"
      :class="{ 'pill-bookmarked': isBookmarked }"
      :title="isBookmarked ? 'Retirer des signets' : 'Sauvegarder dans les signets'"
      :aria-label="isBookmarked ? 'Retirer des signets' : 'Sauvegarder dans les signets'"
      :aria-pressed="isBookmarked"
      @click.stop="$emit('toggle-bookmark')"
    >
      <BookmarkCheck v-if="isBookmarked" :size="14" aria-hidden="true" />
      <Bookmark v-else :size="14" aria-hidden="true" />
    </button>

    <div class="pill-menu-wrap">
      <button
        ref="menuBtnRef"
        class="pill-btn"
        title="Plus d'options"
        aria-label="Plus d'options"
        aria-haspopup="menu"
        :aria-expanded="showMenu"
        aria-controls="msg-menu-list"
        @click.stop="$emit('update:showMenu', !showMenu)"
      >
        <MoreHorizontal :size="14" aria-hidden="true" />
      </button>

      <div
        v-if="showMenu"
        id="msg-menu-list"
        ref="menuRef"
        class="msg-menu"
        role="menu"
        @keydown="onMenuKeydown"
      >
        <!-- Les actions majeures (Repondre / Transferer / Signet) sont deja
             en acces direct dans la pill comme dans Slack — le menu ···
             regroupe les actions secondaires et administratives. -->
        <button
          v-if="appStore.isTeacher"
          class="msg-menu-item"
          :class="{ 'msg-menu-item--active': isPinned }"
          role="menuitemcheckbox"
          :aria-checked="isPinned"
          @click="$emit('toggle-pin')"
        >
          <PinOff v-if="isPinned" :size="12" aria-hidden="true" />
          <Pin v-else :size="12" aria-hidden="true" />
          {{ isPinned ? 'Désépingler' : 'Épingler' }}
        </button>

        <div v-if="appStore.isTeacher" class="msg-menu-sep" role="separator" aria-hidden="true" />

        <button class="msg-menu-item" role="menuitem" @click="$emit('copy')">
          <Copy :size="12" aria-hidden="true" /> Copier le texte
        </button>
        <button class="msg-menu-item" role="menuitem" @click="$emit('copy-link')">
          <Link2 :size="12" aria-hidden="true" /> Copier le lien
        </button>
        <button v-if="canDmAuthor" class="msg-menu-item" role="menuitem" @click="$emit('dm-author')">
          <MessageCircle :size="12" aria-hidden="true" /> Envoyer un message à l'auteur
        </button>
        <button v-if="canEdit" class="msg-menu-item" role="menuitem" @click="$emit('edit')">
          <Pencil :size="12" aria-hidden="true" /> Modifier
        </button>
        <button v-if="canReport" class="msg-menu-item" role="menuitem" @click="$emit('report')">
          <AlertTriangle :size="12" aria-hidden="true" /> Signaler
        </button>
        <template v-if="canDelete">
          <div class="msg-menu-sep" role="separator" aria-hidden="true" />
          <button class="msg-menu-item msg-menu-danger" role="menuitem" @click="$emit('delete')">
            <Trash2 :size="12" aria-hidden="true" /> Supprimer
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Les styles de la barre vivaient dans MessageBubble.vue : scopes au parent,
   ils n'atteignaient pas les boutons de ce composant (18 px au lieu de 32). */

/* ── Barre flottante, visible au survol ou au focus du message ── */
.msg-action-pill {
  position: absolute;
  top: -16px;
  right: 16px;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  background: var(--bg-modal);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  box-shadow: var(--elevation-2);
  z-index: 30;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--motion-fast) var(--ease-out);
}
.msg-row:hover .msg-action-pill,
.msg-row:focus-within .msg-action-pill {
  opacity: 1;
  pointer-events: auto;
}

.pill-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition: background var(--motion-fast) var(--ease-out),
              color var(--motion-fast) var(--ease-out);
}
.pill-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}
.pill-btn:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
  color: var(--text-primary);
}

/* Reactions rapides : l'emoji seul, la reaction deja posee est marquee */
.pill-emoji-btn { font-size: 16px; }
.pill-emoji-btn--reacted { background: var(--accent-subtle); }

.pill-bookmarked { color: var(--color-warning); }

/* ── Selecteur d'emoji complet ── */
.pill-picker-wrap,
.pill-menu-wrap { position: relative; }
.full-picker-pos {
  position: absolute;
  bottom: calc(100% + 6px);
  right: 0;
  z-index: 40;
}

/* ── Menu ··· ── */
.msg-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 220px;
  padding: var(--space-xs);
  background: var(--bg-modal);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  box-shadow: var(--elevation-3);
}
.msg-menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 32px;
  padding: 0 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}
.msg-menu-item > svg { flex-shrink: 0; width: 14px; height: 14px; color: var(--text-muted); }
.msg-menu-item:hover,
.msg-menu-item:focus-visible {
  outline: none;
  background: var(--bg-hover);
  color: var(--text-primary);
}
.msg-menu-item--active,
.msg-menu-item--active > svg { color: var(--accent); }
.msg-menu-danger,
.msg-menu-danger > svg { color: var(--color-danger); }
.msg-menu-danger:hover,
.msg-menu-danger:focus-visible {
  background: color-mix(in srgb, var(--color-danger) 10%, transparent);
  color: var(--color-danger);
}
.msg-menu-sep {
  height: 1px;
  margin: var(--space-xs) 6px;
  background: var(--border);
}

@media (prefers-reduced-motion: reduce) {
  .msg-action-pill,
  .pill-btn { transition: none; }
}
</style>
