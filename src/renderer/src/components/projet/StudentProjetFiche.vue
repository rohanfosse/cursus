<script setup lang="ts">
import { computed, nextTick, ref, toRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Link2, Hash, Megaphone, ExternalLink,
  Award, Users, BookOpen, AlertTriangle, RefreshCw,
} from 'lucide-vue-next'
import { useAppStore }          from '@/stores/app'
import { useTravauxStore }      from '@/stores/travaux'
import { useDocumentsStore }    from '@/stores/documents'
import { useModalsStore }       from '@/stores/modals'
import { avatarColor } from '@/utils/format'
import { numericGradeClass } from '@/utils/grade'
import { fileTypeIcon } from '@/utils/fileTypeIcon'
import { useStudentProjetDevoirs } from '@/composables/useStudentProjetDevoirs'
import { useStudentProjetGroup } from '@/composables/useStudentProjetGroup'
import { useStudentProjetResources } from '@/composables/useStudentProjetResources'
import { useStudentDepositInline } from '@/composables/useStudentDepositInline'
import { useToast } from '@/composables/useToast'
import StudentProjetHeader      from './StudentProjetHeader.vue'
import StudentProjetStats       from './StudentProjetStats.vue'
import StudentProjetDevoirsList from './StudentProjetDevoirsList.vue'
import type { AppDocument, Channel, Devoir } from '@/types'
import type { ProjectMeta } from '@/components/modals/NewProjectModal.vue'

const props = defineProps<{ projectKey: string; promoId: number }>()

const router       = useRouter()
const appStore     = useAppStore()
const travauxStore = useTravauxStore()
const docStore     = useDocumentsStore()
const modals       = useModalsStore()
const { showToast } = useToast()
const mainColRef   = ref<HTMLElement | null>(null)

// ── Metadonnees projet (localStorage) ────────────────────────────────────────
const projectMeta = computed((): ProjectMeta | null => {
  try {
    const raw = localStorage.getItem(`cc_projects_${props.promoId}`)
    const metas = raw ? (JSON.parse(raw) as ProjectMeta[]) : []
    return metas.find(m => m.name === props.projectKey) ?? null
  } catch { return null }
})

// ── Documents + Canaux ────────────────────────────────────────────────────────
const { documents, channels, loading, error: resourcesError, load: retryResources } = useStudentProjetResources(
  toRef(props, 'projectKey'),
  toRef(props, 'promoId'),
)

// ── Devoirs + stats + horloge + classification expired/overdue ───────────────
const {
  now, devoirs, devoirsSubmitted, devoirsPending, devoirsEvent,
  stats, nextDeadlineSoon,
  isExpired,
} = useStudentProjetDevoirs(
  toRef(props, 'projectKey'),
  computed(() => documents.value.length),
  computed(() => channels.value.length),
)

// ── Groupe (si devoir de groupe) ──────────────────────────────────────────────
const { name: groupName, members: groupMembers, loading: loadingGroup } = useStudentProjetGroup(devoirs)

// ── Depot inline (fichier ou lien) avec drag & drop ──────────────────────────
const {
  depositingDevoirId,
  mode: depositMode,
  link: depositLink,
  file: depositFile,
  fileName: depositFileName,
  fileSize: depositFileSize,
  depositing,
  uploading: depositUploading,
  uploadProgress: depositUploadProgress,
  dragOver,
  start: startDeposit,
  cancel: cancelDeposit,
  pickFile,
  clearFile: clearDepositFile,
  onDragOver, onDragLeave, onDrop,
  submit: submitDeposit,
} = useStudentDepositInline(isExpired)

// ── Ouvrir son propre depot (fichier ou lien) ──────────────────────────────
/**
 * Pour les depots de type "link" on peut utiliser le champ link_url deja
 * expose sur Devoir. Pour les fichiers, il faut recuperer file_path via
 * l'API /api/depots — le champ n'est pas denormalise cote student.
 */
async function openDepot(t: Devoir): Promise<void> {
  if (t.link_url) {
    window.api.openExternal(t.link_url)
    return
  }
  try {
    const res = await window.api.getDepots(t.id)
    if (!res?.ok || !res.data?.length) {
      showToast('Dépôt introuvable.', 'error')
      return
    }
    const mine = res.data.find(d => d.student_id === appStore.currentUser?.id) ?? res.data[0]
    const url = mine.link_url || (mine as { file_path?: string | null }).file_path
    if (!url) {
      showToast('URL du dépôt indisponible.', 'error')
      return
    }
    window.api.openExternal(url)
  } catch (err) {
    console.warn('[openDepot] erreur', err)
    showToast('Impossible d\'ouvrir le dépôt.', 'error')
  }
}

// ── Scroll-to-top quand le projet change ─────────────────────────────────
// Sinon l'etudiant qui clique sur un autre projet reste a la meme hauteur
// que dans le precedent, ce qui desoriente (position memorise bizarrement).
watch(() => props.projectKey, async () => {
  await nextTick()
  mainColRef.value?.scrollTo({ top: 0, behavior: 'auto' })
})

// ── Navigation ────────────────────────────────────────────────────────────────
function goToChannel(ch: Channel) {
  appStore.openChannel(ch.id, props.promoId, ch.name, ch.type)
  router.push('/messages')
}

function openDoc(doc: AppDocument) {
  if (doc.type === 'link') {
    window.api.openExternal(doc.content)
  } else {
    docStore.openPreview(doc)
    modals.documentPreview = true
  }
}

function gradeColor(note: string | null | undefined): string {
  return numericGradeClass(note)
}
</script>

<template>
  <div class="spf-shell">

    <!-- ── En-tête ──────────────────────────────────────────────────────── -->
    <header class="spf-header">
      <StudentProjetHeader
        :project-key="projectKey"
        :project-meta="projectMeta"
        :group-name="groupName"
        @back="appStore.activeProject = null"
      />
      <StudentProjetStats
        :stats="stats"
        :next-deadline-soon="nextDeadlineSoon"
      />
    </header>

    <!-- ── Corps ────────────────────────────────────────────────────────── -->
    <div class="spf-body">

      <!-- ── Colonne principale : Devoirs ─────────────────────────────── -->
      <section ref="mainColRef" class="spf-col-main">

        <!-- Squelettes chargement -->
        <div v-if="travauxStore.loading" class="spf-loading">
          <div v-for="i in 3" :key="i" class="skel-card">
            <div class="skel skel-line skel-w30" style="height:11px" />
            <div class="skel skel-line skel-w70" style="height:15px;margin-top:8px" />
          </div>
        </div>

        <div v-else-if="!devoirs.length" class="spf-empty">
          <BookOpen :size="32" class="spf-empty-icon" />
          <p>Aucun devoir pour ce projet.</p>
        </div>

        <template v-else>
          <StudentProjetDevoirsList
            :devoirs-pending="devoirsPending"
            :devoirs-event="devoirsEvent"
            :devoirs-submitted="devoirsSubmitted"
            :now="now"
            :depositing-devoir-id="depositingDevoirId"
            :deposit-mode="depositMode"
            :deposit-link="depositLink"
            :deposit-file="depositFile"
            :deposit-file-name="depositFileName"
            :deposit-file-size="depositFileSize"
            :depositing="depositing"
            :uploading="depositUploading"
            :upload-progress="depositUploadProgress"
            :drag-over="dragOver"
            @start-deposit="startDeposit"
            @cancel-deposit="cancelDeposit"
            @pick-file="pickFile"
            @clear-deposit-file="clearDepositFile"
            @submit-deposit="submitDeposit"
            @open-depot="openDepot"
            @update:deposit-mode="depositMode = $event"
            @update:deposit-link="depositLink = $event"
            @drag-over="onDragOver"
            @drag-leave="onDragLeave"
            @drop="onDrop"
          />
        </template>
      </section>

      <!-- ── Colonne secondaire : Ressources + Canaux ───────────────────── -->
      <aside class="spf-col-aside">

        <!-- Ressources -->
        <div class="spf-aside-section">
          <div class="spf-aside-header">
            <span>Ressources</span>
            <span class="spf-aside-count">{{ documents.length }}</span>
          </div>
          <div v-if="loading" class="spf-aside-loading">
            <div v-for="i in 3" :key="i" class="skel-list-row">
              <div class="skel" style="width:20px;height:20px;border-radius: var(--radius-xs);flex-shrink:0" />
              <div class="skel skel-line skel-w70" />
            </div>
          </div>
          <div v-else-if="resourcesError.docs" class="spf-aside-error">
            <AlertTriangle :size="12" />
            <span>Échec du chargement.</span>
            <button type="button" class="spf-retry-btn" @click="retryResources">
              <RefreshCw :size="11" /> Réessayer
            </button>
          </div>
          <div v-else-if="!documents.length" class="spf-aside-empty">
            Aucune ressource déposée.
          </div>
          <ul v-else class="spf-doc-list">
            <li
              v-for="doc in documents" :key="doc.id"
              class="spf-doc-item"
              :title="doc.name"
              @click="openDoc(doc)"
            >
              <span class="spf-doc-icon">
                <Link2 v-if="doc.type === 'link'" :size="12" />
                <component :is="fileTypeIcon(doc.name)" v-else :size="12" />
              </span>
              <span class="spf-doc-name">{{ doc.name }}</span>
              <ExternalLink :size="11" class="spf-doc-open" />
            </li>
          </ul>
        </div>

        <!-- Canaux -->
        <div class="spf-aside-section" style="margin-top:20px">
          <div class="spf-aside-header">
            <span>Canaux</span>
            <span class="spf-aside-count">{{ channels.length }}</span>
          </div>
          <div v-if="resourcesError.channels" class="spf-aside-error">
            <AlertTriangle :size="12" />
            <span>Échec du chargement.</span>
            <button type="button" class="spf-retry-btn" @click="retryResources">
              <RefreshCw :size="11" /> Réessayer
            </button>
          </div>
          <div v-else-if="!channels.length" class="spf-aside-empty">
            Aucun canal associé.
          </div>
          <ul v-else class="spf-channel-list">
            <li
              v-for="ch in channels" :key="ch.id"
              class="spf-channel-item"
              :title="ch.name"
              @click="goToChannel(ch)"
            >
              <Megaphone v-if="ch.type === 'annonce'" :size="13" class="spf-ch-icon spf-ch-icon--ann" />
              <Hash v-else :size="13" class="spf-ch-icon" />
              <span class="spf-ch-name">{{ ch.name }}</span>
              <ExternalLink :size="11" class="spf-ch-open" />
            </li>
          </ul>
        </div>

        <!-- P3 - Membres du groupe -->
        <div v-if="groupName" class="spf-aside-section" style="margin-top:20px">
          <div class="spf-aside-header">
            <Users :size="11" />
            <span>Mon groupe</span>
            <span class="spf-aside-count">{{ groupMembers.length }}</span>
          </div>
          <div v-if="loadingGroup" class="spf-aside-loading">
            <div v-for="i in 3" :key="i" class="skel-list-row">
              <div class="skel" style="width:24px;height:24px;border-radius:50%;flex-shrink:0" />
              <div class="skel skel-line skel-w70" />
            </div>
          </div>
          <div v-else-if="!groupMembers.length" class="spf-aside-empty">Aucun membre trouvé.</div>
          <ul v-else class="spf-member-list">
            <li
              v-for="m in groupMembers"
              :key="m.student_id"
              class="spf-member-item"
              :class="{ 'spf-member-me': m.student_id === appStore.currentUser?.id }"
            >
              <div class="spf-member-avatar" :style="{ background: avatarColor(m.avatar_initials ?? m.student_name ?? '?') }">
                {{ m.avatar_initials ?? '?' }}
              </div>
              <span class="spf-member-name">{{ m.student_name }}</span>
              <span v-if="m.student_id === appStore.currentUser?.id" class="spf-member-you">moi</span>
            </li>
          </ul>
        </div>

        <!-- P5 - Mes résultats -->
        <div v-if="devoirsSubmitted.length > 0" class="spf-aside-section" style="margin-top:20px">
          <div class="spf-aside-header">
            <Award :size="11" />
            <span>Mes résultats</span>
            <span class="spf-aside-count">{{ stats.graded }}/{{ devoirsSubmitted.length }} notés</span>
          </div>
          <div class="spf-results-list">
            <div
              v-for="t in devoirsSubmitted"
              :key="t.id"
              class="spf-result-row"
            >
              <div class="spf-result-top">
                <span class="spf-result-title">{{ t.title }}</span>
                <span v-if="t.note" class="spf-result-grade" :class="gradeColor(t.note)">{{ t.note }}</span>
                <span v-else class="spf-result-pending">-</span>
              </div>
              <div v-if="t.feedback" class="spf-result-feedback">
                « {{ t.feedback }} »
              </div>
            </div>
          </div>
          <div v-if="stats.avg != null" class="spf-results-avg">
            <Award :size="11" /> Moyenne du projet : <strong>{{ stats.avg }}/20</strong>
          </div>
        </div>

      </aside>
    </div>
  </div>
</template>

<style scoped>
/* Styles propres à la fiche. L'en-tête, les stats et la liste des devoirs
   portent désormais leurs propres styles scoped : ce bloc était global et
   ses classes génériques (.deadline-*, .type-*, .grade-*) débordaient sur
   toute l'application. */
/* ── Shell ── */
.spf-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

/* ── En-tête ── */
.spf-header {
  padding: 14px 24px 12px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* ── Corps ── */
.spf-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* ── Colonne principale ── */
.spf-col-main {
  flex: 1;
  overflow-y: auto;
  padding: 18px 22px;
  border-right: 1px solid var(--border);
  min-width: 0;
}

.spf-loading { display: flex; flex-direction: column; gap: 10px; }

.spf-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 40px 20px;
  color: var(--text-muted);
  font-size: 13px;
}
.spf-empty-icon { opacity: .3; }

/* Notes de la colonne Résultats (classe issue de numericGradeClass) */
.grade-a { background: rgba(var(--color-success-rgb),.15);   color: var(--color-success); }
.grade-b { background: rgba(var(--accent-rgb),.15);  color: var(--accent); }
.grade-c { background: rgba(var(--color-warning-rgb),.15);  color: var(--color-warning); }
.grade-d { background: rgba(var(--color-danger-rgb),.15);   color: var(--color-danger); }
.grade-letter { background: rgba(var(--color-cctl-rgb),.15); color: var(--color-cctl); }

/* ── Colonne secondaire ── */
.spf-col-aside {
  width: 240px;
  flex-shrink: 0;
  overflow-y: auto;
  padding: 18px 16px;
  background: rgba(0,0,0,.04);
}

.spf-aside-section { display: flex; flex-direction: column; gap: 8px; }
.spf-aside-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
}
.spf-aside-count {
  font-size: 10px;
  background: var(--bg-hover);
  padding: 1px 5px;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
}
.spf-aside-loading { display: flex; flex-direction: column; gap: 6px; }
.spf-aside-empty { font-size: 12px; color: var(--text-muted); font-style: italic; }
.spf-aside-error {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-warning);
  padding: 6px 8px;
  background: rgba(var(--color-warning-rgb), .08);
  border-radius: 5px;
  flex-wrap: wrap;
}
.spf-retry-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--text-secondary);
  font-size: 10.5px;
  font-family: inherit;
  border-radius: var(--radius-xs);
  cursor: pointer;
  margin-left: auto;
  transition: background var(--t-fast), color var(--t-fast);
}
.spf-retry-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.spf-doc-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 2px; }
.spf-doc-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 5px;
  cursor: pointer;
  transition: background var(--t-fast);
}
.spf-doc-item:hover { background: var(--bg-hover); }
.spf-doc-item:hover .spf-doc-open { opacity: 1; }
.spf-doc-icon { flex-shrink: 0; color: var(--text-muted); display: flex; align-items: center; }
.spf-doc-name { flex: 1; font-size: 12px; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.spf-doc-open { flex-shrink: 0; color: var(--text-muted); opacity: 0; transition: opacity var(--t-fast); }

.spf-channel-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 2px; }
.spf-channel-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 5px;
  cursor: pointer;
  transition: background var(--t-fast);
}
.spf-channel-item:hover { background: var(--bg-hover); }
.spf-channel-item:hover .spf-ch-open { opacity: 1; }
.spf-ch-icon     { flex-shrink: 0; color: var(--text-muted); }
.spf-ch-icon--ann { color: #E5A842; }
.spf-ch-name     { flex: 1; font-size: 12px; color: var(--text-secondary); }
.spf-ch-open     { flex-shrink: 0; color: var(--text-muted); opacity: 0; transition: opacity var(--t-fast); }

/* ── P3 Membres du groupe ── */
.spf-member-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; }
.spf-member-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  transition: background var(--t-fast);
}
.spf-member-item:hover { background: var(--bg-hover); }
.spf-member-me { background: rgba(var(--color-cctl-rgb),.06); }
.spf-member-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 9px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
  letter-spacing: 0;
}
.spf-member-name { flex: 1; font-size: 12px; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.spf-member-you {
  font-size: 9px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: var(--radius-sm);
  background: rgba(var(--color-cctl-rgb),.15);
  color: var(--color-cctl);
  flex-shrink: 0;
}

/* ── P5 Résultats ── */
.spf-results-list { display: flex; flex-direction: column; gap: 6px; }
.spf-result-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 9px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-elevated);
}
.spf-result-top {
  display: flex;
  align-items: center;
  gap: 6px;
}
.spf-result-title {
  flex: 1;
  font-size: 11.5px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.spf-result-grade {
  font-size: 12px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 5px;
  flex-shrink: 0;
}
.spf-result-pending { font-size: 11px; color: var(--text-muted); flex-shrink: 0; }
.spf-result-feedback {
  font-size: 11px;
  font-style: italic;
  color: var(--text-muted);
  line-height: 1.4;
}
.spf-results-avg {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--text-secondary);
  padding: 6px 9px 0;
  margin-top: 2px;
  border-top: 1px solid var(--border);
}
.spf-results-avg strong { color: var(--text-primary); }
</style>
