import { useAuthStore } from '@/stores/auth'
import type { StaffRole } from '@/types/enums'
import {
  isAdminSubdomain,
  isCreativesSubdomain,
  isCurationSubdomain,
  isRankingSubdomain,
} from '@/utils/subdomain'
import { watch } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    requiresStaff?: boolean
    requiresCreative?: boolean
    requiredRole?: StaffRole
  }
}

function getHomeComponent() {
  if (isAdminSubdomain) return () => import('@/views/staff/AdminPage.vue')
  if (isRankingSubdomain) return () => import('@/views/staff/ranking/RankingDashboardPage.vue')
  if (isCurationSubdomain) return () => import('@/views/CampaignsPage.vue')
  return () => import('@/views/HomePage.vue')
}

function getHomeMeta(): Record<string, unknown> {
  if (isAdminSubdomain) return { requiresStaff: true, requiredRole: 'ADMIN' as StaffRole }
  if (isRankingSubdomain) return { requiresStaff: true, requiredRole: 'RANKING' as StaffRole }
  if (isCurationSubdomain) {
    return { requiresStaff: true, requiredRole: 'CAMPAIGN_CURATOR' as StaffRole }
  }
  return {}
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: getHomeComponent(),
      meta: getHomeMeta(),
    },
    {
      path: '/getting-started',
      name: 'getting-started',
      component: () => import('@/views/GettingStartedPage.vue'),
    },
    {
      path: '/download',
      name: 'download',
      component: () => import('@/views/DownloadPage.vue'),
    },
    {
      path: '/quest',
      name: 'quest',
      component: () => import('@/views/QuestPage.vue'),
    },
    {
      path: '/leaderboards',
      name: 'leaderboards',
      component: () => import('@/views/LeaderboardsPage.vue'),
    },
    {
      path: '/leaderboards/:categoryCode',
      name: 'leaderboards-category',
      component: () => import('@/views/LeaderboardsPage.vue'),
    },
    {
      path: '/maps',
      name: 'maps',
      component: () => import('@/views/MapsPage.vue'),
    },
    {
      path: '/maps/:mapId',
      name: 'map-detail',
      component: () => import('@/views/MapDetailPage.vue'),
    },
    {
      path: '/maps/:mapId/scores/:userId',
      name: 'score',
      component: () => import('@/views/ScorePage.vue'),
    },
    {
      path: '/players/:userId',
      name: 'player-profile',
      component: () => import('@/views/PlayerProfilePage.vue'),
    },
    {
      path: '/players/:userId/snipe',
      name: 'player-snipe',
      component: () => import('@/views/SnipePage.vue'),
    },
    {
      path: '/trade-offers',
      name: 'trade-offers',
      component: () => import('@/views/TradeOffersPage.vue'),
    },
    {
      path: '/trade-offers/new',
      name: 'trade-new',
      component: () => import('@/views/TradeBuilderPage.vue'),
    },
    {
      path: '/market',
      name: 'market',
      component: () => import('@/views/MarketPage.vue'),
    },
    {
      path: '/market/new',
      name: 'market-new',
      component: () => import('@/views/MarketCreatePage.vue'),
    },
    {
      path: '/market/me',
      name: 'market-activity',
      component: () => import('@/views/MarketActivityPage.vue'),
    },
    {
      path: '/market/:listingId',
      name: 'market-listing',
      component: () => import('@/views/MarketListingPage.vue'),
    },
    {
      path: '/ranked-queue',
      name: 'ranked-queue',
      component: () => import('@/views/RankedQueuePage.vue'),
    },
    {
      path: '/ranked-queue/suggest',
      name: 'ranking-hub-suggest',
      component: () => import('@/views/MapImportPage.vue'),
      props: { mode: 'suggest' },
    },
    {
      path: '/ranked-queue/criteria',
      name: 'ranking-hub-criteria',
      component: () => import('@/views/MapImportPage.vue'),
      props: { mode: 'check' },
    },
    {
      path: '/ranked-queue/:ref',
      name: 'ranking-hub-detail',
      component: () => import('@/views/RankingHubDetailPage.vue'),
    },
    {
      path: '/stats',
      name: 'stats',
      component: () => import('@/views/StatsPage.vue'),
    },
    {
      path: '/score-feed',
      name: 'score-feed',
      component: () => import('@/views/ScoreFeedPage.vue'),
    },
    {
      path: '/milestones',
      name: 'milestones',
      component: () => import('@/views/MilestonesPage.vue'),
    },
    {
      path: '/clans',
      name: 'clans',
      component: () => import('@/views/ClansPage.vue'),
    },
    {
      path: '/clans/new',
      name: 'clan-create',
      component: () => import('@/views/ClanCreatePage.vue'),
    },
    {
      path: '/clans/seasons/:slugOrId?',
      redirect: (to) => ({ name: 'clans', query: { season: to.params.slugOrId || undefined } }),
    },
    {
      path: '/clans/wars',
      name: 'clan-wars',
      component: () => import('@/views/ClanWarsPage.vue'),
    },
    {
      path: '/clans/wars/:warId',
      name: 'clan-war',
      component: () => import('@/views/ClanWarPage.vue'),
    },
    {
      path: '/clans/:slugOrId',
      name: 'clan-detail',
      component: () => import('@/views/ClanDetailPage.vue'),
    },
    {
      path: '/campaigns',
      name: 'campaigns',
      component: () => import('@/views/CampaignsPage.vue'),
    },
    {
      path: '/campaigns/:campaignId',
      name: 'campaign-detail',
      component: () => import('@/views/CampaignDetailPage.vue'),
    },
    ...(!isRankingSubdomain ? [
      {
        path: '/news',
        name: 'news',
        component: () => import('@/views/NewsEventsPage.vue'),
      },
    ] : []),
    {
      path: '/wiki/:slug?',
      name: 'wiki',
      component: () => import('@/wiki/WikiPage.vue'),
    },
    {
      path: '/notifications',
      name: 'notifications',
      component: () => import('@/views/NotificationsPage.vue'),
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/views/SettingsPage.vue'),
    },
    {
      path: '/oauth/authorize',
      name: 'oauth-authorize',
      component: () => import('@/views/oauth/AuthorizePage.vue'),
    },
    {
      path: '/developers',
      name: 'developers',
      component: () => import('@/views/DevelopersPage.vue'),
    },
    {
      path: '/developers/:applicationId',
      name: 'developer-application',
      component: () => import('@/views/DeveloperApplicationPage.vue'),
    },
    {
      path: '/credits',
      name: 'credits',
      component: () => import('@/views/CreditsPage.vue'),
    },
    {
      path: '/terms',
      name: 'terms',
      component: () => import('@/views/TermsPage.vue'),
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('@/views/PrivacyPage.vue'),
    },
    {
      path: '/auth/callback',
      name: 'auth-callback',
      component: () => import('@/views/auth/AuthCallbackPage.vue'),
    },
    {
      path: '/login/finish',
      name: 'login-finish',
      component: () => import('@/views/auth/LoginFinishPage.vue'),
    },
    {
      path: '/staff/login',
      name: 'staff-login',
      component: () => import('@/views/staff/AdminLoginPage.vue'),
    },
    {
      path: isRankingSubdomain ? '/login' : '/staff/ranking/login',
      name: 'ranking-login',
      component: () => import('@/views/staff/ranking/RankingLoginPage.vue'),
    },
    {
      path: isCreativesSubdomain ? '/login' : '/staff/creatives/login',
      name: 'creatives-login',
      component: () => import('@/views/staff/creatives/CreativesLoginPage.vue'),
    },
    {
      path: isCurationSubdomain ? '/login' : '/staff/curation/login',
      name: 'curation-login',
      component: () => import('@/views/staff/curation/CurationLoginPage.vue'),
    },
    {
      path: isCreativesSubdomain ? '/manage' : '/staff/creatives',
      name: 'staff-creatives',
      component: () => import('@/views/staff/creatives/CreativesDashboardPage.vue'),
      meta: { requiresStaff: true, requiresCreative: true },
    },
    ...(!isRankingSubdomain ? [
      {
        path: '/staff/ranking',
        name: 'staff-ranking',
        component: () => import('@/views/staff/ranking/RankingDashboardPage.vue'),
        meta: { requiresStaff: true, requiredRole: 'RANKING' as StaffRole },
      },
    ] : []),
    {
      path: isRankingSubdomain ? '/map/:ref' : '/staff/ranking/map/:ref',
      name: 'ranking-map-detail',
      component: () => import('@/views/staff/ranking/RankingMapDetailPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'RANKING' as StaffRole },
    },
    {
      path: isRankingSubdomain ? '/import' : '/staff/ranking/import',
      name: 'ranking-import',
      component: () => import('@/views/MapImportPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'RANKING' as StaffRole },
    },
    {
      path: isRankingSubdomain ? '/activity' : '/staff/ranking/activity',
      name: 'ranking-activity',
      component: () => import('@/views/staff/ranking/VoteActivityPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'RANKING' as StaffRole },
    },
    {
      path: isRankingSubdomain ? '/deactivated' : '/staff/ranking/deactivated',
      redirect: { name: isRankingSubdomain ? 'home' : 'staff-ranking', query: { tab: 'rejected' } },
    },
    {
      path: isRankingSubdomain ? '/batches' : '/staff/ranking/batches',
      name: 'staff-ranking-head',
      component: () => import('@/views/staff/ranking/RankingHeadPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'RANKING' as StaffRole },
    },
    {
      path: isRankingSubdomain ? '/news' : '/staff/ranking/news',
      name: 'staff-ranking-news',
      component: () => import('@/views/staff/ranking/RankingNewsPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'RANKING_HEAD' as StaffRole },
    },
    {
      path: isRankingSubdomain ? '/script' : '/staff/ranking/script',
      name: 'staff-ranking-script',
      component: () => import('@/views/staff/ranking/ComplexityScriptPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'RANKING' as StaffRole },
    },
    {
      path: isRankingSubdomain ? '/batches/build/:batchId?' : '/staff/ranking/batches/build/:batchId?',
      name: 'ranking-batch-builder',
      component: () => import('@/views/staff/ranking/BatchBuilderPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'RANKING_HEAD' as StaffRole },
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/staff/AdminPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'ADMIN' },
    },
    {
      path: '/campaigns/new',
      name: 'campaign-new',
      component: () => import('@/views/staff/campaigns/CampaignEditorPage.vue'),
    },
    {
      path: '/campaigns/:campaignId/edit',
      name: 'campaign-editor',
      component: () => import('@/views/staff/campaigns/CampaignEditorPage.vue'),
    },
    {
      path: '/admin/events/:eventId',
      name: 'admin-event-editor',
      component: () => import('@/views/staff/admin/events/EventEditorPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'ADMIN' },
    },
    {
      path: '/admin/items/crates',
      name: 'admin-crates-list',
      redirect: { name: 'admin', query: { tab: 'items', itab: 'crates' } },
      meta: { requiresStaff: true, requiredRole: 'ADMIN' },
    },
    {
      path: '/admin/items/crates/:crateItemId',
      name: 'admin-crate-editor',
      component: () => import('@/views/staff/admin/items/CrateEditorPage.vue'),
      meta: { requiresStaff: true, requiredRole: 'ADMIN' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundPage.vue'),
    },
  ],
})

export { isRankingSubdomain, isAdminSubdomain, isCreativesSubdomain, isCurationSubdomain }

export const rankingDashboardRoute = isRankingSubdomain ? 'home' : 'staff-ranking'

export const creativesDashboardRoute = 'staff-creatives'

export const curationDashboardRoute = isCurationSubdomain ? 'home' : 'campaigns'

function getLoginRoute(requiredRole?: StaffRole): string {
  if (isRankingSubdomain || requiredRole === 'RANKING' || requiredRole === 'RANKING_HEAD') {
    return 'ranking-login'
  }
  return 'staff-login'
}

async function refreshExpiringStaffToken(auth: ReturnType<typeof useAuthStore>): Promise<boolean> {
  if (!auth.staffToken || !auth.isTokenExpiringSoon) return true
  try {
    await auth.refreshStaffToken()
    return true
  } catch {
    auth.clearStaffAuth()
    return false
  }
}

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (isCreativesSubdomain || isCurationSubdomain || to.meta.requiresStaff) await auth.bootstrap()

  if (isCreativesSubdomain) {
    if (to.name === 'creatives-login' || to.name === 'auth-callback' || to.name === 'login-finish') {
      return
    }
    await refreshExpiringStaffToken(auth)
    if (!auth.hasCreativeAccess) {
      return { name: 'creatives-login', query: { redirect: to.fullPath } }
    }
    return
  }

  if (isCurationSubdomain) {
    if (to.name === 'curation-login' || to.name === 'auth-callback' || to.name === 'login-finish') {
      return
    }
    if (!auth.hasCurationAccess) {
      return { name: 'curation-login', query: { redirect: to.fullPath } }
    }
    return
  }

  if (!to.meta.requiresStaff) return

  if (isAdminSubdomain) {
    if (auth.staffToken && !auth.isAdmin) auth.clearStaffAuth()
    if (!auth.isAdmin) {
      return { name: 'staff-login', query: { redirect: to.fullPath } }
    }
    if (!(await refreshExpiringStaffToken(auth))) {
      return { name: 'staff-login', query: { redirect: to.fullPath } }
    }
    return
  }

  if (to.meta.requiresCreative) {
    await refreshExpiringStaffToken(auth)
    if (!auth.hasCreativeAccess) {
      return { name: 'creatives-login', query: { redirect: to.fullPath } }
    }
    return
  }

  const loginRoute = getLoginRoute(to.meta.requiredRole)

  if (!auth.isStaffAuthorized) {
    return { name: loginRoute, query: { redirect: to.fullPath } }
  }

  if (!(await refreshExpiringStaffToken(auth)) && !auth.isStaffAuthorized) {
    return { name: loginRoute, query: { redirect: to.fullPath } }
  }

  if (to.meta.requiredRole && !auth.hasRole(to.meta.requiredRole)) {
    return { name: rankingDashboardRoute }
  }
})

void router.isReady().then(() => {
  const auth = useAuthStore()
  watch(
    () => auth.currentStaffRole,
    (role, previous) => {
      if (!previous || role === previous) return
      const { path, query, hash } = router.currentRoute.value
      void router.replace({ path, query, hash, force: true })
    },
  )
})

export default router
