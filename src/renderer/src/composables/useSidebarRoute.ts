/**
 * useSidebarRoute - la barre latérale ne s'affiche que là où elle porte une
 * liste : les salons (Messages), les dossiers (Documents) et les étudiants
 * (Fichiers). Ailleurs, le contenu prend toute la largeur.
 *
 * Choix de navigation « B » retenu après l'audit d'interface du 2026-12-09.
 * La barre reste montée partout (elle charge salons et projets en arrière-
 * plan) : seules sa visibilité et celle des boutons qui l'ouvrent changent.
 */
import { computed, type ComputedRef } from 'vue'
import { useRoute } from 'vue-router'

export const SIDEBAR_ROUTES: readonly string[] = ['messages', 'documents', 'fichiers']

export function routeHasSidebar(name: unknown): boolean {
  return typeof name === 'string' && SIDEBAR_ROUTES.includes(name)
}

export function useSidebarRoute(): { hasSidebar: ComputedRef<boolean> } {
  const route = useRoute()
  return { hasSidebar: computed(() => routeHasSidebar(route.name)) }
}
