/**
 * En-tete de la vue Devoirs : breadcrumb projet, hamburger mobile, bouton "Nouveau".
 * Utilise UiPageHeader pour partager la base visuelle avec les autres sections
 * (Messages, Lumen, Agenda, Documents). Cf. design-system/cursus/MASTER.md §7.
 */
<script setup lang="ts">
import { computed, ref } from 'vue'
import { BookOpen, Plus, FolderPlus, Pencil, Trash2 } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore }    from '@/stores/app'
import { useModalsStore } from '@/stores/modals'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import MobileMenuButton from '@/components/layout/MobileMenuButton.vue'
import PromoSelect from '@/components/ui/PromoSelect.vue'
import Modal from '@/components/ui/Modal.vue'
import NewProjectModal, { type ProjectMeta } from '@/components/modals/NewProjectModal.vue'
import ProjectEditPanel from '@/components/sidebar/ProjectEditPanel.vue'
import { useSidebarProjects } from '@/composables/useSidebarProjects'
import { useModules } from '@/composables/useModules'
import { STORAGE_KEYS } from '@/constants'

const appStore = useAppStore()
const modals   = useModalsStore()
const route    = useRoute()
const router   = useRouter()
const { isEnabled } = useModules()

// « Liste | Frise » : la frise a quitté l'accueil enseignant pour cette page.
const showViewToggle = computed(() => appStore.isTeacher && !appStore.activeProject && isEnabled('frise'))
const view = computed(() => route.query.vue === 'frise' ? 'frise' : 'liste')
function setView(v: 'liste' | 'frise') {
  router.replace({ query: { ...route.query, vue: v === 'frise' ? 'frise' : undefined } })
}

// La liste des projets a quitté la barre latérale (navigation B) : on crée,
// renomme et supprime un projet depuis l'en-tête de la page Devoirs.
const { getProjectMeta, saveProjectMeta, deleteProject, getProjectColor, loadCustomProjects } =
  useSidebarProjects(ref([]))

const showNewProject  = ref(false)
const showEditProject = ref(false)

const isCustomProject = computed(() => {
  const key = appStore.activeProject
  if (!key) return false
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_PROJECTS) ?? '[]') as string[]
    return raw.includes(key)
  } catch { return false }
})

function onProjectCreated(name: string) {
  loadCustomProjects()
  appStore.activeProject = name
}

function onProjectSaved(meta: ProjectMeta) {
  if (appStore.activeProject) saveProjectMeta(appStore.activeProject, meta)
  showEditProject.value = false
}

function onDeleteProject() {
  const key = appStore.activeProject
  if (!key) return
  if (!window.confirm(`Supprimer le projet « ${key} » ? Ses devoirs ne sont pas supprimés.`)) return
  deleteProject(key)
  showEditProject.value = false
}
</script>

<template>
  <UiPageHeader section="devoirs">
    <template #leading>
      <MobileMenuButton />
    </template>

    <template #title>
      <div class="dh-title">
        <BookOpen :size="18" />
        <template v-if="appStore.activeProject">
          <button
            type="button"
            class="dh-back"
            title="Voir tous les projets"
            @click="appStore.activeProject = null"
          >Devoirs</button>
          <span class="dh-sep">&rsaquo;</span>
          <span class="dh-project" :title="appStore.activeProject">{{ appStore.activeProject }}</span>
          <button class="dh-project-clear" title="Voir tous les projets" @click="appStore.activeProject = null">&times;</button>
        </template>
        <template v-else>
          <span class="dh-title-text">Devoirs</span>
        </template>
      </div>
    </template>

    <template #actions>
      <div v-if="showViewToggle" class="dh-view" role="group" aria-label="Affichage">
        <button type="button" class="dh-view-btn" :aria-pressed="view === 'liste'" @click="setView('liste')">Liste</button>
        <button type="button" class="dh-view-btn" :aria-pressed="view === 'frise'" @click="setView('frise')">Frise</button>
      </div>
      <PromoSelect v-if="appStore.isStaff" />
      <template v-if="appStore.isTeacher">
        <button v-if="appStore.activeProject" type="button" class="btn-ghost dh-secondary" @click="showEditProject = true">
          <Pencil :size="14" /> Modifier le projet
        </button>
        <button v-else type="button" class="btn-ghost dh-secondary" @click="showNewProject = true">
          <FolderPlus :size="14" /> Nouveau projet
        </button>
        <button class="btn-cta dh-new" aria-label="Nouveau devoir" @click="modals.newDevoir = true">
          <Plus :size="14" /> <span class="dh-new-label">Nouveau devoir</span>
        </button>
      </template>
    </template>
  </UiPageHeader>

  <NewProjectModal v-if="appStore.isTeacher" v-model="showNewProject" @created="onProjectCreated" />

  <Modal v-if="appStore.isTeacher && appStore.activeProject" v-model="showEditProject" title="Modifier le projet" max-width="460px">
    <ProjectEditPanel
      :project-key="appStore.activeProject"
      :meta="getProjectMeta(appStore.activeProject)"
      :color="getProjectColor(appStore.activeProject)"
      @save="onProjectSaved"
      @cancel="showEditProject = false"
    />
    <div v-if="isCustomProject" class="dh-delete-row">
      <button type="button" class="btn-ghost dh-delete" @click="onDeleteProject">
        <Trash2 :size="14" /> Supprimer le projet
      </button>
    </div>
  </Modal>
</template>

<style scoped>
.dh-view {
  display: inline-flex;
  height: 32px;
  padding: 2px;
  border: 1px solid var(--border-input);
  border-radius: var(--radius-sm);
  background: var(--bg-elevated);
}
.dh-view-btn {
  padding: 0 10px;
  border: none;
  border-radius: calc(var(--radius-sm) - 2px);
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.dh-view-btn:hover { color: var(--text-primary); }
.dh-view-btn[aria-pressed='true'] { background: var(--bg-active); color: var(--text-primary); }
.dh-view-btn:focus-visible { outline: 2px solid var(--border-input); outline-offset: 1px; }
.dh-secondary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.dh-delete-row {
  display: flex;
  justify-content: flex-end;
  padding: 0 16px 16px;
}
.dh-delete { color: var(--color-danger); }
/* Mobile : l'en-tête se réduit au titre, au sélecteur de promo et à un
   bouton « + » (choix « Mobile A » de l'audit). */
@media (max-width: 768px) {
  .dh-secondary, .dh-view { display: none; }
  .dh-new-label { display: none; }
  .dh-new { padding-inline: 10px; }
  :deep(.promo-select) { max-width: 150px; }
}
.dh-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
  min-width: 0;
}
.dh-title-text { flex-shrink: 0; }

.dh-back {
  flex-shrink: 0;
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-muted);
  cursor: pointer;
  transition: color var(--motion-fast) var(--ease-out);
}
.dh-back:hover { color: var(--text-primary); }

.dh-channel {
  font-size: 13px;
  font-weight: 400;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dh-sep {
  font-size: 13px;
  color: var(--text-muted);
  opacity: .5;
}

.dh-project {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-cctl);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.dh-project-clear {
  font-size: 10px;
  line-height: 1;
  padding: 2px 5px;
  border: 1px solid var(--border-input);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  font-family: var(--font);
  transition: background var(--motion-fast) var(--ease-out),
              color var(--motion-fast) var(--ease-out);
  flex-shrink: 0;
}
.dh-project-clear:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.dh-new {
  font-size: 13px;
  padding: var(--space-xs) var(--space-md);
}
</style>
