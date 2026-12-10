<script setup lang="ts">
import { watch } from 'vue'
import { ShieldCheck, KeyRound } from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'
import { usePasswordChange } from '@/composables/usePasswordChange'
import PasswordFields from '@/components/auth/PasswordFields.vue'

// Changement volontaire depuis les Paramètres. Le changement imposé à la
// première connexion passe par FirstLoginFlow.
const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{
  'update:modelValue': [v: boolean]
  changed: []
}>()

const { showToast } = useToast()
const form = usePasswordChange()

watch(() => props.modelValue, (open) => { if (open) form.reset() })

async function save() {
  if (await form.save()) {
    showToast('Mot de passe mis à jour.', 'success')
    emit('changed')
    emit('update:modelValue', false)
  }
}

function close() {
  emit('update:modelValue', false)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="modelValue" class="cpw-overlay" @click.self="close">
        <div class="cpw-box" role="dialog" aria-modal="true" aria-labelledby="cpw-title">
          <div class="cpw-header">
            <div class="cpw-header-icon"><KeyRound :size="18" /></div>
            <h3 id="cpw-title" class="cpw-title">Changer le mot de passe</h3>
          </div>

          <div class="cpw-body">
            <PasswordFields :form="form" @submit="save" />
          </div>

          <div class="cpw-footer">
            <button class="btn-ghost" @click="close">Annuler</button>
            <button class="btn-cta cpw-submit" :disabled="!form.canSubmit || form.saving" @click="save">
              <ShieldCheck v-if="!form.saving" :size="15" />
              <span>{{ form.saving ? 'Enregistrement…' : 'Mettre à jour' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.cpw-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, .55);
  display: flex;
  align-items: center;
  justify-content: center;
}

.cpw-box {
  width: 100%;
  max-width: 420px;
  background: var(--bg-modal);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--elevation-3);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* En-tête */
.cpw-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 20px 16px;
  border-bottom: 1px solid var(--border);
}

.cpw-header-icon {
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.cpw-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

/* Corps */
.cpw-body {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* Pied */
.cpw-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid var(--border);
}

.cpw-submit {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Transitions */
.modal-enter-active, .modal-leave-active { transition: opacity var(--motion-fast) var(--ease-out); }
.modal-enter-from, .modal-leave-to       { opacity: 0; }
.modal-enter-active .cpw-box,
.modal-leave-active .cpw-box             { transition: transform var(--motion-fast) var(--ease-out); }
.modal-enter-from .cpw-box,
.modal-leave-to .cpw-box                 { transform: translateY(-10px) scale(.97); }
</style>
