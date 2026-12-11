export interface AnalyticsSummary {
  totalPageviews: number
  uniqueVisitors: number
  uniqueSessions: number
  topPages: Array<{ path: string; views: number }>
  topDomains: Array<{ domain: string; views: number }>
  deviceBreakdown: Array<{ device: string; count: number }>
  dailyViews: Array<{ date: string; views: number }>
  domainDailyViews: Array<{ domain: string; date: string; views: number }>
}

