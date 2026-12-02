/**
 * In-memory Operational Metrics Registry (PRD.md §11 & ROADMAP Phase 10)
 */

export interface OperationalMetricsSnapshot {
  startedAt: string;
  uptimeSeconds: number;
  requestsByRoute: Record<string, number>;
  rateLimitRejections: number;
  securityBlocks: number;
}

class OperationalMetricsRegistry {
  private readonly startedAtMs = Date.now();
  private routeCounts = new Map<string, number>();
  private rateLimitBlocks = 0;
  private securityRejections = 0;

  public recordRequest(routeKey: string): void {
    this.routeCounts.set(routeKey, (this.routeCounts.get(routeKey) || 0) + 1);
  }

  public recordRateLimit(): void {
    this.rateLimitBlocks++;
  }

  public recordSecurityBlock(): void {
    this.securityRejections++;
  }

  public getSnapshot(): OperationalMetricsSnapshot {
    return {
      startedAt: new Date(this.startedAtMs).toISOString(),
      uptimeSeconds: Math.floor((Date.now() - this.startedAtMs) / 1000),
      requestsByRoute: Object.fromEntries(this.routeCounts.entries()),
      rateLimitRejections: this.rateLimitBlocks,
      securityBlocks: this.securityRejections,
    };
  }
}

export const metricsRegistry = new OperationalMetricsRegistry();
