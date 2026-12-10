<script setup lang="ts">
import {
  Check, Reply, AlertTriangle, Pin, SmilePlus,
} from 'lucide-vue-next'
import UiRoleBadge from '@/components/ui/UiRoleBadge.vue'
import { computed, ref, watch } from 'vue'
import { useAppStore }      from '@/stores/app'
import { useMessagesStore } from '@/stores/messages'
import Avatar       from '@/components/ui/Avatar.vue'
import ContextMenu  from '@/components/ui/ContextMenu.vue'
import MessageActionPill from '@/components/chat/MessageActionPill.vue'
import MessageLightbox from '@/components/chat/MessageLightbox.vue'
import MessageReportDialog from '@/components/chat/MessageReportDialog.vue'
import ForwardMessageModal from '@/components/chat/ForwardMessageModal.vue'
import EmojiPicker from '@/components/ui/EmojiPicker.vue'
import PollRenderer from '@/components/chat/PollRenderer.vue'
import LinkPreviewCard from '@/components/chat/LinkPreviewCard.vue'
import { parsePoll, contentWithoutPoll } from '@/utils/poll'
import { renderMessageContent } from '@/utils/html'
import { formatTime }      from '@/utils/date'
import { authUrl }         from '@/utils/auth'
import { useBubbleActions }   from '@/composables/useBubbleActions'
import { useToast }            from '@/composables/useToast'
import { useBubbleReactions } from '@/composables/useBubbleReactions'
import { useBubbleBookmarks } from '@/composables/useBubbleBookmarks'
import { useBubbleMenu }      from '@/composables/useBubbleMenu'
import { useLinkPreviews, extractUrls, type LinkPreview } from '@/composables/useLinkPreviews'
import { usePrefs } from '@/composables/usePrefs'
import { useLocalTasks } from '@/composables/useLocalTasks'
import type { Message } from '@/types'

interface Props {
  msg:         Message
  grouped?:    boolean
  searchTerm?: string
}

const props = withDefaults(defineProps<Props>(), { grouped: false, searchTerm: '' })

const appStore      = useAppStore()
const messagesStore = useMessagesStore()

// ── Composables
const msgGetter   = () => props.msg
const searchGetter = () => props.searchTerm

const {
  isMine, isPinned, isEdited, canEdit, canDelete, hasQuote,
  openDmWithAuthor, onReply: _onReply, togglePin: _togglePin,
  copyMessage: _copyMessage, startEdit: _startEdit,
  editing, editContent, editEl, commitEdit, cancelEdit, onEditKeydown,
  confirmingDelete, deleteMessage: _deleteMessage, confirmDelete, cancelDelete,
  reportingMsg, reportReason, reportMessage, onMsgClick,
} = useBubbleActions(msgGetter)

const {
  REACT_TYPES, QUICK_REACTS, showPicker, quickReact, pickEmojiReact, reactionsToShow,
} = useBubbleReactions(msgGetter)

const { isBookmarked, toggleBookmark } = useBubbleBookmarks(msgGetter)

const {
  lightboxUrl, showMenu,
  ctxVisible, ctxX, ctxY, onContextMenu, ctxItems, ctxQuickEmojiItems,
  content, color, imagePreviewUrl, closeAll: _closeAll,
  copyPermalink,
} = useBubbleMenu(msgGetter, searchGetter, {
  isMine:   () => isMine.value,
  isPinned: () => isPinned.value,
  canEdit:  () => canEdit.value,
  canDelete: () => canDelete.value,
  onReply:      () => { _onReply(); showMenu.value = false },
  copyMessage:  () => { _copyMessage(); showMenu.value = false },
  startEdit:    () => { showMenu.value = false; _startEdit() },
  togglePin:    () => { _togglePin(); showMenu.value = false },
  deleteMessage: () => { showMenu.value = false; _deleteMessage() },
  reportingMsg,
  // Les 5 favoris de l'utilisateur — cohérent entre hover pill et ctx menu.
  // Passé en fonction pour rester réactif aux changements dans Settings.
  quickReactTypes: () => QUICK_REACTS.value,
  reactWithType: (type: string) => { quickReact(type) },
  bookmark: {
    isBookmarked: () => isBookmarked.value,
    toggle:       () => { toggleBookmark(); showMenu.value = false },
  },
})

// ── Wrappers qui ferment aussi le menu (utilises par la pill d'actions)
function onReply()      { _onReply(); showMenu.value = false }
function togglePin()    { _togglePin(); showMenu.value = false }
function copyMessage()  { _copyMessage(); showMenu.value = false }
function startEdit()    { showMenu.value = false; _startEdit() }
function deleteMessage(){ showMenu.value = false; _deleteMessage() }
function copyMessageLink() { copyPermalink(); showMenu.value = false }
function dmAuthor()        { openDmWithAuthor(); showMenu.value = false }
function reportMessageFromPill() { reportingMsg.value = true; showMenu.value = false }

// ── Transfert de message (modal dediee) ──────────────────────────────────
const showForward = ref(false)
function onForward() { showMenu.value = false; showForward.value = true }

// ── Picker inline a cote des reactions deja posees (style Slack) ─────────
// Quand un message a deja >=1 reaction, un bouton "+ emoji" semi-transparent
// apparait en bout de ligne pour permettre d'en ajouter une autre sans passer
// par la pill d'actions flottante (plus rapide, plus visible).
const showInlineEmojiPicker = ref(false)
const inlineEmojiWrapRef = ref<HTMLElement | null>(null)

function toggleInlineEmojiPicker(e?: Event) {
  e?.stopPropagation()
  showInlineEmojiPicker.value = !showInlineEmojiPicker.value
}
function onInlineEmojiPick(emoji: string) {
  // Reutilise le flow existant (toggleReaction via store) pour rester coherent
  // avec le picker de la pill d'actions et le quick-react.
  pickEmojiReact(emoji)
  showInlineEmojiPicker.value = false
}
// Fermeture au clic exterieur : listener pose uniquement quand ouvert.
function handleInlinePickerOutside(e: MouseEvent) {
  if (!inlineEmojiWrapRef.value) return
  if (!inlineEmojiWrapRef.value.contains(e.target as Node)) {
    showInlineEmojiPicker.value = false
  }
}
watch(showInlineEmojiPicker, (open) => {
  if (open) setTimeout(() => document.addEventListener('click', handleInlinePickerOutside), 0)
  else document.removeEventListener('click', handleInlinePickerOutside)
})

// ── Capacites derivees pour la pill d'actions (props explicites)
const canReport = computed(() => !isMine.value)
const canDmAuthor = computed(() => !isMine.value && props.msg.author_id != null)

// Set des types deja reactes par l'utilisateur — permet aux chips quick-react
// de la pill d'afficher un etat "active" (inspire Discord).
const myReactedTypes = computed<ReadonlySet<string>>(
  () => messagesStore.userVotes[props.msg.id] ?? new Set(),
)

function closeAll() { _closeAll(showPicker, confirmingDelete) }

// ── Click sur le texte du message : lightbox si image, sinon handler normal ──
const { showToast } = useToast()

function onTextClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  // Bouton "Copier" dans l'en-tete d'un bloc de code : intercepte avant le
  // flow standard pour copier le texte brut dans le presse-papiers (le
  // rendu est v-html, donc on passe par delegation).
  const copyBtn = target.closest('[data-action="copy-code"]') as HTMLElement | null
  if (copyBtn) {
    e.preventDefault()
    e.stopPropagation()
    const block = copyBtn.closest('.code-block')
    const codeEl = block?.querySelector('code')
    const text = codeEl?.textContent ?? ''
    if (text) {
      navigator.clipboard.writeText(text).then(() => {
        showToast('Code copié.', 'success')
        copyBtn.classList.add('is-copied')
        setTimeout(() => copyBtn.classList.remove('is-copied'), 1500)
      }).catch(() => { showToast('Erreur lors de la copie.', 'error') })
    }
    return
  }
  // Checkbox de checklist GFM : coche locale par utilisateur. Le message
  // source (markdown `- [ ]` / `- [x]`) n'est jamais modifié ; chaque
  // utilisateur maintient son propre overlay d'états via useLocalTasks.
  // Cliquer prend le currentTarget.checked (ce que le navigateur vient de
  // toggler) et l'enregistre comme override.
  const taskCheckbox = target.closest('input[type="checkbox"]') as HTMLInputElement | null
  if (taskCheckbox && target.closest('.msg-text')) {
    e.preventDefault()
    e.stopPropagation()
    handleTaskToggle(taskCheckbox)
    return
  }
  const img = target.closest('img.msg-inline-img') as HTMLImageElement | null
  if (img?.src) { lightboxUrl.value = img.src; return }
  onMsgClick(e)
}

/**
 * Toggle l'override local de la tâche cliquée (état personnel, non synchronisé).
 * L'index est posé par renderMessageContent via `data-task-idx` sur chaque
 * checkbox — plus fiable que de compter dans le DOM (robuste aux
 * re-rendus partiels et au cache interne).
 */
const { setOverride: setLocalTaskOverride } = useLocalTasks()
function handleTaskToggle(clicked: HTMLInputElement) {
  const idxAttr = clicked.getAttribute('data-task-idx')
  if (idxAttr == null) return
  const idx = Number.parseInt(idxAttr, 10)
  if (!Number.isFinite(idx) || idx < 0) return
  // Le navigateur a déjà toggle l'état côté DOM avant que preventDefault ne
  // bloque : on lit clicked.checked pour savoir ce que l'utilisateur veut.
  // On mémorise cet override — au prochain render, l'overlay s'appliquera.
  setLocalTaskOverride(props.msg.id, idx, clicked.checked)
}

// ── Link preview (unfurl) — resolution async, respect de la pref user
const { getPref } = usePrefs()
const { resolve: resolveLinks } = useLinkPreviews()
const linkPreviews = ref<LinkPreview[]>([])

async function loadLinkPreviews() {
  if (getPref('unfurlEnabled') === false) { linkPreviews.value = []; return }
  const urls = extractUrls(props.msg.content)
  if (!urls.length) { linkPreviews.value = []; return }
  const res = await resolveLinks(urls)
  linkPreviews.value = res
}
loadLinkPreviews()
watch(() => props.msg.content, loadLinkPreviews)

// ── Sondage embarque : detecte le marqueur, rend le bloc, masque la 1re ligne
const pollDefinition = computed(() => parsePoll(props.msg.content))
const renderedContentWithoutPoll = computed(() => {
  if (!pollDefinition.value) return null
  const rest = contentWithoutPoll(props.msg.content)
  if (!rest) return ''
  return renderMessageContent(rest, props.searchTerm, appStore.currentUser?.name ?? '')
})
</script>

<template>
  <div
    class="msg-row"
    :class="{ grouped, pinned: isPinned, editing }"
    :data-msg-id="msg.id"
    @click.self="closeAll"
    @contextmenu.prevent="onContextMenu"
  >
    <!-- Avatar + pastille présence -->
    <template v-if="!grouped">
      <div class="msg-avatar-wrap">
        <Avatar
          :initials="msg.author_initials || msg.author_name.slice(0, 2).toUpperCase()"
          :color="color"
          :photo-data="msg.author_photo"
        />
        <span v-if="appStore.isUserOnline(msg.author_name)" class="presence-dot presence-online"></span>
      </div>
    </template>
    <div v-else class="msg-avatar-placeholder" />

    <!-- Corps -->
    <div class="msg-body">

      <!-- En-tête auteur + heure -->
      <template v-if="!grouped">
        <div class="msg-meta">
          <span
            class="msg-author"
            :class="{ clickable: !isMine }"
            :role="isMine ? undefined : 'button'"
            :tabindex="isMine ? undefined : 0"
            :title="isMine ? '' : 'Cliquer pour envoyer un message direct'"
            @click="openDmWithAuthor"
            @keydown.enter="openDmWithAuthor"
          >{{ msg.author_name }}</span>
          <UiRoleBadge v-if="msg.author_type === 'teacher'" role="teacher" size="xs" :icon="false" />
          <span class="msg-time" :title="new Date(msg.created_at).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })">{{ formatTime(msg.created_at) }}</span>
          <span v-if="isEdited" class="msg-edited-tag">(modifié)</span>
          <span v-if="isPinned" class="msg-pin-tag">
            <Pin :size="12" aria-hidden="true" />Épinglé
          </span>
        </div>
      </template>

      <!-- Citation (reply-to) -->
      <div v-if="hasQuote" class="msg-quote" role="button" tabindex="0" @click="closeAll" @keydown.enter="closeAll">
        <Reply :size="11" class="msg-quote-icon" />
        <span class="msg-quote-author">{{ msg.reply_to_author }}</span>
        <span class="msg-quote-preview">{{ msg.reply_to_preview }}</span>
      </div>

      <!-- Texte - mode lecture -->
      <template v-if="!editing">
        <!-- Sondage structure (si le message commence par ::poll::) -->
        <template v-if="pollDefinition">
          <PollRenderer :msg="msg" :definition="pollDefinition" />
          <!-- Texte complementaire eventuel apres le sondage (eslint-disable vue/no-v-html) -->
          <!-- eslint-disable vue/no-v-html -->
          <div
            v-if="renderedContentWithoutPoll"
            class="msg-text msg-text--after-poll"
            @click="onTextClick"
            v-html="renderedContentWithoutPoll"
          />
          <!-- eslint-enable vue/no-v-html -->
        </template>

        <!-- Message standard -->
        <template v-else>
          <!-- eslint-disable vue/no-v-html -->
          <div class="msg-text" @click="onTextClick" v-html="content" />
          <!-- eslint-enable vue/no-v-html -->

          <!-- Prévisualisation image inline (bare URL hors markdown, ex. lien collé) -->
          <div v-if="imagePreviewUrl" class="msg-img-preview">
            <img :src="authUrl(imagePreviewUrl)" alt="Aperçu" loading="lazy" @click="lightboxUrl = imagePreviewUrl!" />
          </div>

          <!-- Link previews (unfurl OpenGraph) -->
          <LinkPreviewCard
            v-for="p in linkPreviews"
            :key="p.url"
            :preview="p"
          />
        </template>
      </template>

      <!-- Texte - mode édition inline -->
      <div v-else class="msg-edit-box">
        <textarea
          ref="editEl"
          v-model="editContent"
          class="msg-edit-input"
          rows="2"
          @keydown="onEditKeydown"
        />
        <div class="msg-edit-footer">
          <span class="msg-edit-hint">Entrée · valider &nbsp;·&nbsp; Échap · annuler</span>
          <button class="btn-icon msg-edit-save" title="Valider" aria-label="Valider la modification" @click="commitEdit">
            <Check :size="13" />
          </button>
        </div>
      </div>

      <!-- Confirmation de suppression inline -->
      <Transition name="del-confirm-fade">
        <div v-if="confirmingDelete" class="msg-delete-confirm">
          <AlertTriangle :size="13" class="del-icon" />
          <span class="del-label">Supprimer ce message définitivement ?</span>
          <button class="del-btn del-btn-danger" @click="confirmDelete">Supprimer</button>
          <button class="del-btn del-btn-cancel" @click="cancelDelete">Annuler</button>
        </div>
      </Transition>

      <!-- Réactions affichées sous le texte -->
      <div v-if="reactionsToShow.length && !editing" class="msg-reactions-row">
        <button
          v-for="r in reactionsToShow"
          :key="r.type"
          class="msg-reaction-pill"
          :class="{ mine: r.isMine }"
          :aria-label="`Réagir ${r.emoji}`"
          :title="messagesStore.getReactionUsers(msg.id, r.type).join(', ') || undefined"
          @click="messagesStore.toggleReaction(msg.id, r.type)"
        >
          <span class="reaction-emoji">{{ r.emoji }}</span>
          <span class="reaction-count">{{ r.count }}</span>
        </button>

        <!-- Bouton "+ emoji" quasi-transparent qui apparait quand il y a deja
             au moins une reaction : permet d'en ajouter une autre sans passer
             par la pill d'actions (style Slack/Discord "add reaction"). -->
        <div ref="inlineEmojiWrapRef" class="msg-reaction-add-wrap">
          <button
            class="msg-reaction-add"
            :class="{ 'is-open': showInlineEmojiPicker }"
            type="button"
            aria-label="Ajouter une réaction"
            aria-haspopup="dialog"
            :aria-expanded="showInlineEmojiPicker"
            title="Ajouter une réaction"
            @click="toggleInlineEmojiPicker"
          >
            <SmilePlus :size="14" aria-hidden="true" />
          </button>
          <div v-if="showInlineEmojiPicker" class="msg-reaction-add-picker" @click.stop>
            <EmojiPicker @pick="onInlineEmojiPick" />
          </div>
        </div>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════
         PILL D'ACTIONS (style Slack) - au survol
    ════════════════════════════════════════════ -->
    <MessageActionPill
      v-if="!editing"
      :quick-reacts="QUICK_REACTS"
      :is-pinned="isPinned"
      :is-bookmarked="isBookmarked"
      :can-edit="canEdit"
      :can-delete="canDelete"
      :can-report="canReport"
      :can-dm-author="canDmAuthor"
      :my-reacted-types="myReactedTypes"
      :show-picker="showPicker"
      :show-menu="showMenu"
      @update:show-picker="showPicker = $event"
      @update:show-menu="showMenu = $event"
      @reply="onReply"
      @quick-react="quickReact"
      @pick-emoji="pickEmojiReact"
      @toggle-pin="togglePin"
      @toggle-bookmark="toggleBookmark"
      @copy="copyMessage"
      @copy-link="copyMessageLink"
      @dm-author="dmAuthor"
      @edit="startEdit"
      @delete="deleteMessage"
      @report="reportMessageFromPill"
      @forward="onForward"
    />

    <!-- Modal "Transferer le message" : ouverte depuis le menu actions. -->
    <ForwardMessageModal
      v-model="showForward"
      :message="msg"
    />

    <!-- Menu contextuel (clic droit) -->
    <ContextMenu
      v-if="ctxVisible"
      :x="ctxX"
      :y="ctxY"
      :items="ctxItems"
      :quick-emojis="ctxQuickEmojiItems"
      @close="ctxVisible = false"
    />

  </div>

  <!-- Lightbox image + dialog signalement -->
  <Teleport to="body">
    <MessageLightbox :url="lightboxUrl" @close="lightboxUrl = null" />
    <MessageReportDialog
      :open="reportingMsg"
      :message-preview="msg.content.slice(0, 100) + (msg.content.length > 100 ? '...' : '')"
      :reason="reportReason"
      @update:open="reportingMsg = $event"
      @update:reason="reportReason = $event"
      @submit="reportMessage"
    />
  </Teleport>
</template>

<style scoped>
/* Texte complementaire eventuel apres un sondage : compact, sous le bloc */
.msg-text--after-poll {
  margin-top: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

/* ════════════════════════════════════════════
   LIGNE DE MESSAGE - hover + états
════════════════════════════════════════════ */

/* Pastille de présence sur l'avatar */
.msg-avatar-wrap {
  position: relative;
  flex-shrink: 0;
}
.msg-avatar-wrap .presence-dot {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--bg-main);
}
.presence-online  { background: var(--color-success); }

/* Fond subtil au survol - style Discord/Slack */
.msg-row {
  position: relative;
  transition: background-color .12s ease;
}
.msg-row:hover {
  background: rgba(255, 255, 255, 0.025);
  border-radius: var(--radius-xs);
}
.msg-row.editing { background: rgba(var(--accent-rgb), .04); border-radius: var(--radius-sm); }


/* ════════════════════════════════════════════
   TYPOGRAPHIE & MÉTA
════════════════════════════════════════════ */
.msg-meta {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 1px;
}

/* Nom de l'auteur */
.msg-author {
  font-weight: 700;
  font-size: 13px;
  color: var(--text-primary);
  letter-spacing: .005em;
}
.msg-author.clickable { cursor: pointer; }
.msg-author.clickable:hover { color: var(--accent); text-decoration: underline; }

/* Message épinglé : le mot, dans la ligne de l'auteur (pas de fond teinté) */
.msg-pin-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: var(--text-muted);
}
.msg-pin-tag svg { color: var(--color-warning); }

/* Heure - plus discrète */
.msg-time {
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}
.msg-edited-tag { font-size: 11px; color: var(--text-muted); font-style: italic; }

/* ════════════════════════════════════════════
   CITATION (reply-to)
════════════════════════════════════════════ */
.msg-quote {
  display: flex;
  align-items: baseline;
  gap: 5px;
  padding: 3px 8px;
  margin-bottom: 4px;
  background: var(--bg-hover);
  border-radius: 4px;
  max-width: 100%;
  overflow: hidden;
  cursor: default;
}
.msg-quote-icon   { color: var(--text-muted); flex-shrink: 0; }
.msg-quote-author {
  font-size: 11px;
  font-weight: 700;
  color: var(--accent-light);
  white-space: nowrap;
  flex-shrink: 0;
}
.msg-quote-preview {
  font-size: 11px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}

/* ════════════════════════════════════════════
   CONTENU ENRICHI - blockquote, code, pre
════════════════════════════════════════════ */
/* Blockquotes markdown */
:deep(.msg-text blockquote) {
  margin: 6px 0;
  padding: 6px 12px;
  background: var(--bg-hover);
  border-radius: 6px;
  color: var(--text-secondary);
  font-style: italic;
}

/* Code inline */
:deep(.msg-text code) {
  font-family: var(--font-mono);
  font-size: .88em;
  background: color-mix(in srgb, var(--text-primary) 7%, transparent);
  border: none;
  border-radius: var(--radius-xs);
  padding: 1px 4px;
  color: inherit;
}
/* Dans un bloc de code, le code n'a ni fond ni cadre (pas de boite dans la boite) */
:deep(.msg-text pre code),
:deep(.msg-text pre code.hljs) {
  display: block;
  padding: 0;
  background: none;
  border: none;
  font-size: inherit;
}

/* ════════════════════════════════════════════
   BLOCS DE CODE — style GitHub/Notion
════════════════════════════════════════════ */
/* Le fond du body etait `rgba(0, 0, 0, .32)`, ce qui en dark theme sur
   `--bg-main: #1a1b1d` donne un noir a peine plus fonce que le chat — le
   bloc se confondait visuellement avec le fond. On utilise maintenant
   `--bg-elevated`, plus contraste et coherent avec le header (cf.
   `.code-block-head` ci-dessous). En light theme, ca donne aussi un vrai
   look "carte" comme GitHub / Notion. */
:deep(.code-block) {
  position: relative;
  margin: 10px 0;
  border-radius: var(--radius);
  overflow: hidden;
  border: 1px solid var(--border);
  /* var(--code-bg) en light = #F8F9FB (off-white propre, distinct de la bubble
     blanche). En dark on retombe sur --bg-elevated qui contraste deja. */
  background: var(--code-bg, var(--bg-elevated));
}

/* Header : langue a gauche + meta + bouton Copier a droite */
:deep(.code-block-head) {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px 5px 14px;
  background: var(--bg-elevated);
  border-bottom: 1px solid var(--border);
  min-height: 28px;
}
:deep(.code-lang) {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  font-family: var(--font-mono);
  text-transform: none;
  letter-spacing: 0;
  background: none;
  padding: 0;
}
:deep(.code-lines) {
  font-size: 10.5px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}
/* Bouton "Copier" : discret, s'active au hover, feedback "Copie!" quand cliqué */
:deep(.code-copy) {
  margin-left: auto;
  padding: 3px 10px;
  font-family: var(--font);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background var(--motion-fast) var(--ease-out),
              color var(--motion-fast) var(--ease-out),
              border-color var(--motion-fast) var(--ease-out);
}
:deep(.code-copy:hover) {
  background: var(--bg-hover);
  color: var(--text-primary);
  border-color: var(--border-input);
}
:deep(.code-copy.is-copied) {
  background: rgba(var(--color-success-rgb), .15);
  color: var(--color-success);
  border-color: rgba(var(--color-success-rgb), .4);
}
:deep(.code-copy.is-copied::before) {
  content: 'Copié';
}
:deep(.code-copy.is-copied) {
  font-size: 0;
}
:deep(.code-copy.is-copied::before) {
  font-size: 11px;
}

/* Contenu code : typo mono + scroll horizontal sur long code */
:deep(.code-block pre) {
  margin: 0;
  padding: 12px 16px;
  overflow-x: auto;
  font-size: 12.5px;
  line-height: 1.6;
  font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, Menlo, Consolas, monospace;
  tab-size: 2;
}
/* Scrollbar fine et discrete dans le bloc */
:deep(.code-block pre::-webkit-scrollbar) {
  height: 8px;
}
:deep(.code-block pre::-webkit-scrollbar-track) {
  background: transparent;
}
:deep(.code-block pre::-webkit-scrollbar-thumb) {
  background: rgba(255, 255, 255, .08);
  border-radius: var(--radius-xs);
}
:deep(.code-block pre::-webkit-scrollbar-thumb:hover) {
  background: rgba(255, 255, 255, .15);
}

/* ════════════════════════════════════════════
   FORMULES MATHEMATIQUES (KaTeX)
   ════════════════════════════════════════════ */
/* Inline `$x^2$` : suit le flux du texte, petite marge pour respirer */
:deep(.msg-text .katex) {
  font-size: 1.05em;
  color: inherit;
}
/* Display `$$...$$` : bloc centre avec respiration verticale et possible
   scroll horizontal sur formules larges (matrices, fractions profondes) */
:deep(.msg-text .katex-display) {
  margin: 10px 0;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: rgba(var(--accent-rgb), .04);
  border: 1px solid rgba(var(--accent-rgb), .12);
  overflow-x: auto;
  overflow-y: hidden;
}
:deep(.msg-text .katex-display > .katex) {
  font-size: 1.15em;
  white-space: nowrap;
}
/* Erreur KaTeX : pill rouge pour indiquer une formule invalide */
:deep(.msg-text .msg-math-error) {
  background: rgba(var(--color-danger-rgb), .12);
  color: var(--color-danger);
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  border: 1px solid rgba(var(--color-danger-rgb), .3);
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 11.5px;
}

/* ════════════════════════════════════════════
   CHECKLISTS GFM (- [ ] / - [x]) — v2.241
   Classes posees par utils/html.ts (msg-tasklist / msg-task /
   msg-task--done + data-task-idx). Coche locale par utilisateur, persistee
   en localStorage via useLocalTasks — le message source n'est pas modifié.
   Design : vrai look TODO cardée, items cliquables pleine largeur avec
   feedback visuel clair (hover, focus, done).
════════════════════════════════════════════ */
:deep(.msg-text ul.msg-tasklist) {
  list-style: none;
  padding: 8px 6px;
  margin: 8px 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: color-mix(in srgb, var(--bg-elevated) 50%, transparent);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
:deep(.msg-text li.msg-task) {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 7px;
  line-height: 1.4;
  cursor: pointer;
  user-select: none;
  transition: background var(--motion-fast) var(--ease-out);
}
:deep(.msg-text li.msg-task:hover) {
  background: color-mix(in srgb, var(--accent) 8%, transparent);
}
/* Checkbox custom : carrée arrondie, nette, visible en dark & light. */
:deep(.msg-text li.msg-task input[type="checkbox"]) {
  appearance: none;
  -webkit-appearance: none;
  width: 18px;
  height: 18px;
  min-width: 18px;
  flex: 0 0 18px;
  margin: 0;
  background: transparent;
  border: 1.75px solid color-mix(in srgb, var(--text-muted) 65%, transparent);
  border-radius: 5px;
  cursor: pointer;
  position: relative;
  box-sizing: border-box;
  transition:
    background var(--motion-fast) var(--ease-out),
    border-color var(--motion-fast) var(--ease-out),
    box-shadow var(--motion-fast) var(--ease-out),
    transform .12s cubic-bezier(.34, 1.56, .64, 1);
}
:deep(.msg-text li.msg-task:hover input[type="checkbox"]:not(:checked)) {
  border-color: var(--color-success);
  box-shadow: 0 0 0 3px rgba(var(--color-success-rgb), .12);
}
:deep(.msg-text li.msg-task input[type="checkbox"]:focus-visible) {
  outline: none;
  box-shadow: 0 0 0 3px rgba(var(--accent-rgb), .35);
}
:deep(.msg-text li.msg-task input[type="checkbox"]:checked) {
  background: var(--color-success);
  border-color: var(--color-success);
  transform: scale(1.05);
}
:deep(.msg-text li.msg-task input[type="checkbox"]:checked::after) {
  content: '';
  position: absolute;
  top: 2px;
  left: 5px;
  width: 4px;
  height: 8px;
  border: solid #fff;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}
/* Tache cochee : texte raye, couleur atténuée, pas de background (on garde
   l'indicateur visuel uniquement sur la checkbox + le texte). */
:deep(.msg-text li.msg-task--done) {
  color: var(--text-muted);
  text-decoration: line-through;
  text-decoration-color: color-mix(in srgb, var(--text-muted) 60%, transparent);
  text-decoration-thickness: 1.5px;
}
/* Nested tasks : retire la petite bordure du container imbriqué pour éviter
   la "boîte dans une boîte" quand une sous-tâche est rendue. */
:deep(.msg-text li.msg-task ul.msg-tasklist) {
  margin: 4px 0 0 22px;
  padding: 4px;
  background: transparent;
  border: none;
}

/* ════════════════════════════════════════════
   TABLEAUX MARKDOWN - style Notion / Linear
════════════════════════════════════════════ */
/* Wrapper scroll horizontal sur petit ecran sans deformer la bubble */
:deep(.msg-text table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  margin: 10px 0;
  border-collapse: separate;
  border-spacing: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-elevated);
  box-shadow: var(--elevation-1);
  font-variant-numeric: tabular-nums;
  /* tab-size pour code imbrique eventuel */
  tab-size: 2;
}
:deep(.msg-text table thead) {
  background: var(--bg-active);
}
:deep(.msg-text table th),
:deep(.msg-text table td) {
  padding: 8px 14px;
  font-size: 13px;
  line-height: 1.5;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid var(--border);
  border-right: 1px solid var(--border);
}
:deep(.msg-text table th:last-child),
:deep(.msg-text table td:last-child) {
  border-right: none;
}
:deep(.msg-text table th) {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-secondary);
  white-space: nowrap;
}
/* Zebra striping pour lisibilite sur tables denses */
:deep(.msg-text table tbody tr:nth-child(even)) {
  background: rgba(255, 255, 255, .015);
}
:deep(.msg-text table tbody tr:hover) {
  background: rgba(var(--accent-rgb), .05);
}
:deep(.msg-text table tbody tr:last-child td) {
  border-bottom: none;
}
/* Code inline dans une cellule : plus discret pour ne pas etouffer */
:deep(.msg-text table code) {
  font-size: .85em;
  padding: 1px 5px;
  color: var(--accent);
  background: rgba(var(--accent-rgb), .1);
  border: 1px solid rgba(var(--accent-rgb), .2);
}

/* ════════════════════════════════════════════
   PRÉVISUALISATION IMAGE
════════════════════════════════════════════ */
.msg-img-preview {
  margin-top: 6px;
  max-width: 340px;
}
.msg-img-preview img {
  max-width: 100%;
  max-height: 220px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  cursor: pointer;
  display: block;
  object-fit: cover;
  transition: opacity .15s;
}
.msg-img-preview img:hover { opacity: .88; }

/* ════════════════════════════════════════════
   RÉACTIONS : plates, sans ombre ni rebond
════════════════════════════════════════════ */
.msg-reactions-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs);
  margin-top: var(--space-xs);
}

.msg-reaction-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: var(--bg-hover);
  color: var(--text-secondary);
  font-family: var(--font);
  line-height: 1;
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease-out);
}
.msg-reaction-pill:hover { border-color: var(--border-input); }
.msg-reaction-pill:focus-visible { outline: none; box-shadow: var(--focus-ring); }
/* Sa propre reaction : teinte d'accent, sans graisse ni halo */
.msg-reaction-pill.mine {
  background: var(--accent-subtle);
  border-color: rgba(var(--accent-rgb), .35);
  color: var(--accent);
}

.reaction-emoji { font-size: 15px; line-height: 1; }
.reaction-count { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }

/* Ajouter une reaction : n'apparait qu'au survol ou au focus du message
   (toujours visible sur ecran tactile, sans survol). */
.msg-reaction-add-wrap { position: relative; display: inline-flex; }
.msg-reaction-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  opacity: 0;
  transition: opacity var(--motion-fast) var(--ease-out),
              background var(--motion-fast) var(--ease-out);
}
.msg-row:hover .msg-reaction-add,
.msg-reaction-add:focus-visible,
.msg-reaction-add.is-open { opacity: 1; }
.msg-reaction-add:hover,
.msg-reaction-add.is-open {
  background: var(--bg-hover);
  color: var(--text-primary);
}
.msg-reaction-add:focus-visible { outline: none; box-shadow: var(--focus-ring); }
@media (hover: none) {
  .msg-reaction-add { opacity: 1; }
}

/* Picker positionne au-dessus du bouton — evite le chevauchement du texte
   du message suivant (empeche aussi le picker d'etre coupe en bas d'ecran). */
.msg-reaction-add-picker {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 0;
  z-index: 40;
}

/* ════════════════════════════════════════════
   ÉDITION INLINE
════════════════════════════════════════════ */
.msg-edit-box { margin-top: 2px; }
.msg-edit-input {
  width: 100%;
  background: var(--bg-hover);
  border: 1.5px solid var(--accent);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: 13.5px;
  font-family: var(--font);
  padding: 7px 10px;
  resize: none;
  outline: none;
  box-shadow: 0 0 0 3px rgba(var(--accent-rgb),.15);
  line-height: 1.5;
}
.msg-edit-input:focus-visible { outline: 2px solid var(--accent); outline-offset: -1px; }
.msg-edit-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 4px;
}
.msg-edit-hint { font-size: 10.5px; color: var(--text-muted); }
.msg-edit-save { color: var(--color-success); }
.msg-edit-save:hover { background: rgba(39,174,96,.12); }

/* ════════════════════════════════════════════
   CONFIRMATION SUPPRESSION INLINE
════════════════════════════════════════════ */
.msg-delete-confirm {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  padding: 7px 12px;
  background: color-mix(in srgb, var(--color-danger) 9%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-danger) 22%, transparent);
  border-radius: 7px;
  max-width: fit-content;
}

.del-icon { color: var(--color-danger); flex-shrink: 0; }

.del-label {
  font-size: 13px;
  color: var(--color-danger);
  font-weight: 600;
  white-space: nowrap;
}

.del-btn {
  font-size: 12px;
  font-family: var(--font);
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 5px;
  border: none;
  cursor: pointer;
  transition: opacity .12s;
  white-space: nowrap;
}
.del-btn:hover { opacity: .85; }

.del-btn-danger {
  background: var(--color-danger);
  color: #fff;
}

.del-btn-cancel {
  background: var(--bg-hover);
  color: var(--text-secondary);
  border: 1px solid var(--border-input);
}
.del-btn-cancel:hover { color: var(--text-primary); background: var(--bg-active); }

.del-confirm-fade-enter-active { transition: opacity .14s ease, transform .14s ease; }
.del-confirm-fade-leave-active { transition: opacity .10s ease, transform .10s ease; }
.del-confirm-fade-enter-from, .del-confirm-fade-leave-to { opacity: 0; transform: translateY(-4px); }

/* Pas d'animation d'entree ici : MessageList anime deja les nouveaux
   messages (TransitionGroup). L'animer ici la rejouait sur chaque ligne a
   chaque ouverture de canal. */
@media (prefers-reduced-motion: reduce) {
  .msg-reaction-add { transition: none !important; }
}

/* Les styles du lightbox et de la modale de signalement ont ete deplaces
   dans MessageLightbox.vue et MessageReportDialog.vue respectivement (v2.229.0). */
</style>
