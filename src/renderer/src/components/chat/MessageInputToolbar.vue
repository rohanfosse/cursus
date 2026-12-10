<script setup lang="ts">
  // Barre d'actions du MessageInput.
  // La mise en forme se replie derriere « Aa » : au repos, la barre ne garde
  // que l'essentiel (mentionner, emoji, joindre, envoyer). L'etat ouvert ou
  // ferme est memorise dans les preferences.
  import { ref, computed } from 'vue'
  import {
    Send, Paperclip, Loader2,
    Bold, Italic, Code, SquareCode, Strikethrough, Quote, List, ListOrdered,
    Smile, Eye, EyeOff, Clock,
  } from 'lucide-vue-next'
  import { usePrefs } from '@/composables/usePrefs'

  const showEmojiPicker = ref(false)

  const EMOJIS = ['😊','😂','🤣','😍','🤔','😮','😢','👍','👏','🔥','❤️','✅','🎉','💯','🙏','👋','⭐','💡','🎯','⚡']

  const props = defineProps<{
    content: string
    sending: boolean
    attaching: boolean
    showPreview: boolean
    showCharCount: boolean
    charCount: number
    charCountOver: boolean
    isOfflineOrDisconnected: boolean
    maxMessageLength: number
    showSignatureToggle: boolean
    requestSignature: boolean
  }>()

  const emit = defineEmits<{
    fmtWrap: [open: string, close: string]
    fmtLinePrefix: [prefix: string]
    fmtInsertBlock: []
    triggerMention: []
    triggerChannel: []
    triggerDevoir: []
    attachFile: []
    send: []
    schedule: []
    'update:showPreview': [v: boolean]
    'update:requestSignature': [v: boolean]
    insertEmoji: [emoji: string]
  }>()

  const { getPref, setPref } = usePrefs()
  const showFormatting = ref(getPref('composerFormatting') === true)
  function toggleFormatting() {
    showFormatting.value = !showFormatting.value
    setPref('composerFormatting', showFormatting.value)
  }
  const enterToSend = getPref('enterToSend') ?? true

  const hasContent = computed(() => props.content.trim().length > 0)
</script>

<template>
  <div class="mi-actions-row">
    <div class="mi-actions-left">
      <button
        class="mi-icon-btn"
        :class="{ active: showFormatting }"
        title="Mise en forme"
        aria-label="Mise en forme"
        :aria-pressed="showFormatting"
        @mousedown.prevent
        @click="toggleFormatting"
      >
        <span class="mi-fmt-toggle" aria-hidden="true">Aa</span>
      </button>
      <button
        class="mi-icon-btn mi-fmt-mention"
        title="Mentionner quelqu'un"
        aria-label="Mentionner quelqu'un"
        @mousedown.prevent="emit('triggerMention')"
      >@</button>

      <!-- Boutons de mise en forme (repliés par défaut) -->
      <div v-if="showFormatting" class="mi-fmt-group" role="toolbar" aria-label="Mise en forme">
        <div class="mi-fmt-divider" />
        <button class="mi-fmt-btn" title="Gras (Ctrl+B)" aria-label="Gras" @mousedown.prevent="emit('fmtWrap', '**', '**')">
          <Bold :size="14" />
        </button>
        <button class="mi-fmt-btn" title="Italique (Ctrl+I)" aria-label="Italique" @mousedown.prevent="emit('fmtWrap', '*', '*')">
          <Italic :size="14" />
        </button>
        <button class="mi-fmt-btn" title="Barré" aria-label="Barré" @mousedown.prevent="emit('fmtWrap', '~~', '~~')">
          <Strikethrough :size="14" />
        </button>
        <button class="mi-fmt-btn" title="Code" aria-label="Code" @mousedown.prevent="emit('fmtWrap', '`', '`')">
          <Code :size="14" />
        </button>
        <button class="mi-fmt-btn" title="Bloc de code" aria-label="Bloc de code" @mousedown.prevent="emit('fmtInsertBlock')">
          <SquareCode :size="14" />
        </button>
        <div class="mi-fmt-divider" />
        <button class="mi-fmt-btn" title="Citation" aria-label="Citation" @mousedown.prevent="emit('fmtLinePrefix', '> ')">
          <Quote :size="14" />
        </button>
        <button class="mi-fmt-btn" title="Liste à puces" aria-label="Liste à puces" @mousedown.prevent="emit('fmtLinePrefix', '- ')">
          <List :size="14" />
        </button>
        <button class="mi-fmt-btn" title="Liste numérotée" aria-label="Liste numérotée" @mousedown.prevent="emit('fmtLinePrefix', '1. ')">
          <ListOrdered :size="14" />
        </button>
        <div class="mi-fmt-divider" />
        <button class="mi-fmt-btn mi-fmt-mention" title="Citer un canal" aria-label="Citer un canal" @mousedown.prevent="emit('triggerChannel')">#</button>
        <button class="mi-fmt-btn mi-fmt-mention" title="Citer un devoir" aria-label="Citer un devoir" @mousedown.prevent="emit('triggerDevoir')">\</button>
        <button
          class="mi-fmt-btn"
          :class="{ active: showPreview }"
          :title="showPreview ? 'Revenir à la saisie' : 'Aperçu'"
          :aria-label="showPreview ? 'Revenir à la saisie' : 'Aperçu'"
          :aria-pressed="showPreview"
          @click="emit('update:showPreview', !showPreview)"
        >
          <EyeOff v-if="showPreview" :size="14" />
          <Eye v-else :size="14" />
        </button>
      </div>

      <!-- Rappel clavier, seulement pendant la frappe -->
      <span v-if="hasContent && !showFormatting" class="mi-key-hint">
        {{ enterToSend ? 'Maj+Entrée pour aller à la ligne' : 'Ctrl+Entrée pour envoyer' }}
      </span>
    </div>

    <div class="mi-actions-right">
      <div class="mi-emoji-wrapper">
        <button class="mi-icon-btn" title="Emoji" aria-label="Emoji" @click="showEmojiPicker = !showEmojiPicker">
          <Smile :size="15" />
        </button>
        <div v-if="showEmojiPicker" class="mi-emoji-panel">
          <button
            v-for="e in EMOJIS" :key="e" class="mi-emoji-btn"
            @mousedown.prevent="emit('insertEmoji', e); showEmojiPicker = false"
          >{{ e }}</button>
        </div>
      </div>
      <button
        class="mi-icon-btn"
        :class="{ attaching }"
        title="Joindre un fichier"
        aria-label="Joindre un fichier"
        :disabled="attaching"
        @click="emit('attachFile')"
      >
        <Loader2 v-if="attaching" :size="15" class="mi-spinner" />
        <Paperclip v-else :size="15" />
      </button>
      <span v-if="showCharCount" class="mi-char-count" :class="{ over: charCountOver }">
        {{ charCount }}/{{ maxMessageLength }}
      </span>
      <!-- Programmer l'envoi : n'apparait qu'avec un message a envoyer -->
      <button
        v-if="hasContent"
        class="mi-icon-btn"
        :disabled="sending || charCountOver"
        title="Programmer l'envoi"
        aria-label="Programmer l'envoi"
        @click="emit('schedule')"
      >
        <Clock :size="15" />
      </button>
      <button
        id="btn-send"
        class="mi-send-btn"
        :disabled="!hasContent || sending || isOfflineOrDisconnected || charCountOver"
        :title="isOfflineOrDisconnected ? 'Hors ligne' : charCountOver ? 'Message trop long' : 'Envoyer'"
        aria-label="Envoyer"
        @click="emit('send')"
      >
        <Loader2 v-if="sending" :size="14" class="mi-spinner" />
        <Send v-else :size="14" />
        <span class="mi-send-label">Envoyer</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
/* ── Barre d'actions ── */
.mi-actions-row {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  flex-wrap: nowrap;
}

.mi-actions-left {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

/* Groupe formatage */
.mi-fmt-group {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}
.mi-fmt-group::-webkit-scrollbar { display: none; }

.mi-fmt-btn,
.mi-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  color: var(--text-muted);
  font-family: var(--font);
  transition: background var(--motion-fast) var(--ease-out),
              color var(--motion-fast) var(--ease-out);
}
.mi-fmt-btn:hover,
.mi-icon-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-primary);
}
.mi-fmt-btn:focus-visible,
.mi-icon-btn:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}
.mi-icon-btn:disabled { opacity: .35; cursor: not-allowed; }
.mi-fmt-btn.active,
.mi-icon-btn.active {
  color: var(--accent);
  background: var(--accent-subtle);
}

.mi-fmt-toggle {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -.01em;
}

.mi-fmt-mention {
  font-size: 15px;
  font-weight: 600;
}

.mi-fmt-divider {
  width: 1px;
  height: 16px;
  background: var(--border);
  margin: 0 var(--space-xs);
  flex-shrink: 0;
}

.mi-key-hint {
  margin-left: var(--space-sm);
  font-size: 11px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  user-select: none;
}

/* Emoji picker */
.mi-emoji-wrapper { position: relative; }
.mi-emoji-panel {
  position: absolute;
  bottom: 36px;
  right: 0;
  background: var(--bg-modal);
  border: 1px solid var(--border-input);
  border-radius: var(--radius);
  box-shadow: var(--elevation-3);
  padding: var(--space-sm);
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 2px;
  z-index: 500;
  width: 210px;
}
.mi-emoji-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  font-size: 18px;
  cursor: pointer;
}
.mi-emoji-btn:hover { background: var(--bg-hover); }

/* Actions droite */
.mi-actions-right {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
  flex-shrink: 0;
}

.mi-char-count {
  font-size: 11px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  padding: 0 var(--space-xs);
}
.mi-char-count.over { color: var(--color-danger); font-weight: 600; }

/* Bouton Envoyer */
.mi-send-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  margin-left: var(--space-xs);
  padding: 0 12px;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--accent);
  color: #fff;
  font-family: var(--font);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity var(--motion-fast) var(--ease-out),
              background var(--motion-fast) var(--ease-out);
  white-space: nowrap;
  line-height: 1;
}
.mi-send-btn:not(:disabled):hover { background: var(--accent-hover); }
.mi-send-btn:focus-visible { outline: none; box-shadow: var(--focus-ring); }
.mi-send-btn:disabled {
  opacity: .35;
  cursor: not-allowed;
}

/* Spinner */
@keyframes mi-spin { to { transform: rotate(360deg); } }
.mi-spinner { animation: mi-spin .65s linear infinite; flex-shrink: 0; }

@media (prefers-reduced-motion: reduce) {
  .mi-fmt-btn, .mi-icon-btn, .mi-send-btn { transition: none; }
  .mi-spinner { animation: none; }
}
</style>
