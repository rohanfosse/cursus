<script setup lang="ts">
/**
 * Champs du changement de mot de passe (actuel, nouveau, confirmation),
 * avec la force et les critères. L'état vit dans usePasswordChange, chez
 * le parent, qui garde la main sur l'enregistrement et les boutons.
 */
import { Eye, EyeOff, Check, Circle } from 'lucide-vue-next'
import type { PasswordChangeForm } from '@/composables/usePasswordChange'

const props = withDefaults(defineProps<{
  form: PasswordChangeForm
  currentLabel?: string
}>(), {
  currentLabel: 'Mot de passe actuel',
})
const emit = defineEmits<{ submit: [] }>()

// Objet de formulaire réactif partagé avec le parent (usePasswordChange) :
// les champs y écrivent directement, c'est voulu.
const f = props.form
</script>

<template>
  <div class="pwf">
    <div class="form-group">
      <label class="form-label" for="pwf-current">{{ currentLabel }}</label>
      <div class="pwf-input-wrap">
        <input
          id="pwf-current"
          v-model="f.currentPwd"
          :type="f.showCurrent ? 'text' : 'password'"
          class="form-input pwf-input"
          autocomplete="current-password"
          @keydown.enter="emit('submit')"
        />
        <button class="pwf-eye" type="button" :aria-label="f.showCurrent ? 'Masquer' : 'Afficher'" @click="f.showCurrent = !f.showCurrent">
          <EyeOff v-if="f.showCurrent" :size="15" />
          <Eye v-else :size="15" />
        </button>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label" for="pwf-new">Nouveau mot de passe</label>
      <div class="pwf-input-wrap">
        <input
          id="pwf-new"
          v-model="f.newPwd"
          :type="f.showNew ? 'text' : 'password'"
          class="form-input pwf-input"
          autocomplete="new-password"
          aria-describedby="pwf-criteria"
        />
        <button class="pwf-eye" type="button" :aria-label="f.showNew ? 'Masquer' : 'Afficher'" @click="f.showNew = !f.showNew">
          <EyeOff v-if="f.showNew" :size="15" />
          <Eye v-else :size="15" />
        </button>
      </div>

      <div v-if="f.strengthInfo" class="pwf-strength">
        <div class="pwf-strength-bar">
          <div class="pwf-strength-fill" :style="{ width: f.strengthInfo.width, background: f.strengthInfo.color }" />
        </div>
        <span class="pwf-strength-label" :style="{ color: f.strengthInfo.color }">{{ f.strengthInfo.label }}</span>
      </div>

      <ul id="pwf-criteria" class="pwf-criteria">
        <li :class="{ ok: f.criteria.length }"><Check v-if="f.criteria.length" :size="12" /><Circle v-else :size="12" /> 8 caractères minimum</li>
        <li :class="{ ok: f.criteria.uppercase }"><Check v-if="f.criteria.uppercase" :size="12" /><Circle v-else :size="12" /> Une majuscule</li>
        <li :class="{ ok: f.criteria.number }"><Check v-if="f.criteria.number" :size="12" /><Circle v-else :size="12" /> Un chiffre</li>
        <li :class="{ ok: f.criteria.special }"><Check v-if="f.criteria.special" :size="12" /><Circle v-else :size="12" /> Un caractère spécial</li>
      </ul>
      <p v-if="f.sameAsOld" class="pwf-error-text">Choisissez un mot de passe différent de l'actuel.</p>
    </div>

    <div class="form-group">
      <label class="form-label" for="pwf-confirm">Confirmer le nouveau mot de passe</label>
      <div class="pwf-input-wrap">
        <input
          id="pwf-confirm"
          v-model="f.confirmPwd"
          :type="f.showConfirm ? 'text' : 'password'"
          class="form-input pwf-input"
          :class="{ 'pwf-error': f.mismatch }"
          autocomplete="new-password"
          @keydown.enter="emit('submit')"
        />
        <button class="pwf-eye" type="button" :aria-label="f.showConfirm ? 'Masquer' : 'Afficher'" @click="f.showConfirm = !f.showConfirm">
          <EyeOff v-if="f.showConfirm" :size="15" />
          <Eye v-else :size="15" />
        </button>
      </div>
      <p v-if="f.mismatch" class="pwf-error-text">Les mots de passe ne correspondent pas.</p>
    </div>
  </div>
</template>

<style scoped>
.pwf { display: flex; flex-direction: column; gap: 14px; }
.pwf .form-group { margin: 0; }

.pwf-input-wrap { position: relative; }
.pwf-input { padding-right: 40px !important; }

.pwf-eye {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  display: flex;
  border-radius: var(--radius-sm);
}
.pwf-eye:hover { color: var(--text-primary); }
.pwf-eye:focus-visible { outline: var(--focus-ring); outline-offset: 1px; }

.pwf-error { border-color: var(--color-danger) !important; }
.pwf-error-text { font-size: 12px; color: var(--color-danger); margin: 6px 0 0; }

.pwf-strength { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.pwf-strength-bar { flex: 1; height: 4px; background: var(--bg-hover); border-radius: 2px; overflow: hidden; }
.pwf-strength-fill { height: 100%; border-radius: 2px; transition: width var(--motion-slow) var(--ease-out); }
.pwf-strength-label { font-size: 12px; font-weight: 600; white-space: nowrap; }

.pwf-criteria {
  list-style: none;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 12px;
  margin: 8px 0 0;
  padding: 0;
}
.pwf-criteria li {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}
.pwf-criteria li.ok { color: var(--color-success); }
</style>
