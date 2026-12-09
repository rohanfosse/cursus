/**
 * registry.ts - Registre des widgets du bento etudiant.
 * Chaque widget est decrit par un id unique, un label, une icone,
 * une description, une categorie, des tailles supportees et un etat par defaut.
 */
import type { WidgetDef } from '@/types/widgets'
import {
  FolderOpen, Award, FileText, Mic,
  MessageSquare, FileBox, Activity, ListChecks,
  Clock, Quote, CalendarDays, TrendingUp, Bookmark, Timer,
  Hourglass, Users, Flame, LayoutGrid, Target,
  Inbox, Newspaper, Keyboard,
} from 'lucide-vue-next'

// Re-export pour compatibilite (l'ancien WidgetDef venait d'ici)
export type { WidgetDef } from '@/types/widgets'

export const STUDENT_WIDGETS: WidgetDef[] = [
  // ── Widgets par defaut (v2.97 — dashboard simplifie) ──
  { id: 'echeances',     label: 'Mes prochains devoirs', icon: ListChecks,  description: 'CCTLs, livrables et soutenances à venir',   category: 'essential',      sizes: ['2x1', '2x2', '4x1'],         defaultSize: '2x2', defaultEnabled: true,  role: 'student' },
  { id: 'project',       label: 'Projet en cours',     icon: FolderOpen,    description: 'Progression du projet actif',               category: 'tracking',       sizes: ['1x1', '2x1', '2x2'],         defaultSize: '2x1', defaultEnabled: true,  role: 'student' },
  { id: 'weekplanner',   label: 'Planning semaine',    icon: LayoutGrid,    description: 'Vue semaine avec échéances et événements',      category: 'essential',      sizes: ['2x1', '2x2', '4x1'],         defaultSize: '2x1', defaultEnabled: true,  role: 'student' },
  // ── Widgets optionnels ──
  { id: 'exams',         label: 'Prochaines épreuves', icon: Award,         description: 'CCTLs et études de cas à venir',            category: 'essential',      sizes: ['1x1', '2x1'],                defaultSize: '2x1', defaultEnabled: false, role: 'student' },
  { id: 'livrables',     label: 'Prochains livrables', icon: FileText,      description: 'Livrables à rendre',                        category: 'essential',      sizes: ['1x1', '2x1'],                defaultSize: '1x1', defaultEnabled: false, role: 'student' },
  { id: 'soutenances',   label: 'Soutenances',         icon: Mic,           description: 'Présentations à venir',                     category: 'essential',      sizes: ['1x1', '2x1'],                defaultSize: '1x1', defaultEnabled: false, role: 'student' },
  { id: 'feedback',      label: 'Dernier retour',      icon: MessageSquare, description: 'Dernier retour sur un devoir',              category: 'communication',  sizes: ['1x1', '2x1'],                defaultSize: '2x1', defaultEnabled: false, role: 'student' },
  { id: 'recentDoc',     label: 'Document récent',     icon: FileBox,       description: 'Dernier document partagé',                  category: 'communication',  sizes: ['1x1', '2x1'],                defaultSize: '1x1', defaultEnabled: false, role: 'student' },
  { id: 'dailyGoal',     label: 'Objectif du jour',    icon: Target,        description: 'Votre objectif personnel du jour (réinitialisé chaque jour)', category: 'productivity', sizes: ['1x1', '2x1'],             defaultSize: '1x1', defaultEnabled: false, role: 'student' },
  { id: 'promoActivity', label: 'Activité promo',      icon: Activity,      description: 'Présence et rendus de la promo',            category: 'tracking',       sizes: ['2x1', '4x1'],                defaultSize: '2x1', defaultEnabled: false, role: 'student' },
  { id: 'streak',        label: 'Série active',        icon: Flame,         description: 'Jours consécutifs d\'activité',              category: 'tracking',       sizes: ['1x1'],                        defaultSize: '1x1', defaultEnabled: false, role: 'student' },
  // ── Widgets optionnels (desactives par defaut) ──
  { id: 'clock',         label: 'Horloge',             icon: Clock,         description: 'Heure et date en temps réel',               category: 'fun',            sizes: ['1x1'],                        defaultSize: '1x1', defaultEnabled: false, role: 'both' },
  { id: 'quote',         label: 'Citation du jour',    icon: Quote,         description: 'Citation motivante quotidienne',            category: 'fun',            sizes: ['1x1', '2x1'],                defaultSize: '2x1', defaultEnabled: false, role: 'both' },
  { id: 'calendar',      label: 'Calendrier',          icon: CalendarDays,  description: 'Mini calendrier avec échéances',            category: 'productivity',   sizes: ['2x1', '2x2'],                defaultSize: '2x1', defaultEnabled: false, role: 'student' },
  { id: 'progress',      label: 'Progression',         icon: TrendingUp,    description: 'Anneau de progression globale',             category: 'tracking',       sizes: ['1x1'],                        defaultSize: '1x1', defaultEnabled: false, role: 'student' },
  { id: 'quicklinks',    label: 'Liens rapides',       icon: Bookmark,      description: 'Accès rapide à vos liens favoris',          category: 'productivity',   sizes: ['1x1', '2x1'],                defaultSize: '1x1', defaultEnabled: false, role: 'both' },
  { id: 'pomodoro',      label: 'Minuteur 25 min',     icon: Timer,         description: 'Minuteur : 25 min de concentration + 5 min de pause',           category: 'productivity',   sizes: ['1x1'],                        defaultSize: '1x1', defaultEnabled: false, role: 'both' },
  { id: 'grades',        label: 'Mes notes',           icon: Award,         description: 'Dernières notes reçues',                    category: 'tracking',       sizes: ['1x1', '2x1', '2x2'],         defaultSize: '2x1', defaultEnabled: false, role: 'student' },
  { id: 'bookmarks',     label: 'Sauvegardes',         icon: Bookmark,      description: 'Messages sauvegardés',                      category: 'communication',  sizes: ['1x1', '2x1'],                defaultSize: '1x1', defaultEnabled: false, role: 'both' },
  { id: 'countdown',     label: 'Compte à rebours',    icon: Hourglass,     description: 'Temps restant avant la prochaine échéance', category: 'essential',      sizes: ['1x1'],                        defaultSize: '1x1', defaultEnabled: false, role: 'student' },
  { id: 'group',         label: 'Mon groupe',          icon: Users,         description: 'Membres de votre groupe de projet',         category: 'tracking',       sizes: ['1x1', '2x1'],                defaultSize: '1x1', defaultEnabled: false, role: 'student' },
  // ── Nouveaux widgets v2.165 ──
  { id: 'messages',      label: 'Messages',            icon: MessageSquare, description: 'DMs et mentions non lus',                  category: 'communication',  sizes: ['1x1', '2x1', '2x2'],         defaultSize: '2x1', defaultEnabled: true,  role: 'student' },
  { id: 'rendus',        label: 'Rendus en attente',   icon: Inbox,         description: 'Devoirs rendus en attente de note',         category: 'tracking',       sizes: ['1x1', '2x1', '2x2'],         defaultSize: '2x1', defaultEnabled: true,  role: 'student' },
  { id: 'actu',          label: 'Quoi de neuf',        icon: Newspaper,      description: 'Nouveautés Cursus',                         category: 'fun',            sizes: ['1x1', '2x1'],                defaultSize: '2x1', defaultEnabled: false, role: 'both' },
  // ── TypeRace (v2.170 — mini-jeu typing speed avec leaderboard promo) ──
  { id: 'typerace',      label: 'TypeRace',            icon: Keyboard,      description: 'Mini-jeu de vitesse de frappe + classement du jour', category: 'fun',           sizes: ['2x1', '2x2'],                defaultSize: '2x1', defaultEnabled: false, role: 'both' },
]
