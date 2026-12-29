// Pure pagination state helpers for FacilityFinderSection so external county
// jumps (e.g., from CountyQuickViewModal) reset pagination to page 1 on the
// same render without firing a stale-page request or setState-in-effect.

export function getPaginationScopeKey(selectedCounty, selectionResetKey = 0) {
  return `${selectedCounty || ""}::${selectionResetKey}`
}

export function resolveFacilityPage(pageState, scopeKey) {
  if (!pageState || pageState.scopeKey !== scopeKey) {
    return 1
  }
  return pageState.page
}

export function nextFacilityPageState(prevState, scopeKey, updater) {
  const currentPage = resolveFacilityPage(prevState, scopeKey)
  const nextPage =
    typeof updater === "function" ? updater(currentPage) : updater
  return {
    scopeKey,
    page: Math.max(1, Number(nextPage) || 1),
  }
}
