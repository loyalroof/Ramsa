import React from 'react';
import { CRAFT_LIST, REGIONAL_DESTINATIONS } from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import type {
  BusinessCategory,
  DashboardState,
  FamilyBusiness,
  PrivacyConsentMetadata,
} from '../types';
import { DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';
import { FamilyBusinessesSection } from './FamilyBusinessesSection';
import { ScrollReveal } from './ScrollReveal';

interface LocalMakerDashboardProps {
  lang: Lang;
  dashboard: DashboardState;
  onRefresh: () => void;
  onJumpToVisitor: () => void;
  onPlayClick: () => void;
  onMakerProfileView?: (business: FamilyBusiness) => void;
  onMakerContactClick?: (business: FamilyBusiness) => void;
  onCreateBusiness: (
    payload: {
      businessName: string;
      arabicName?: string;
      familyOwner: string;
      town: string;
      category: BusinessCategory;
      offerings: string;
      contact: string;
    } & PrivacyConsentMetadata
  ) => Promise<void>;
}

function formatRelativeTime(isoString: string, lang: Lang): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (lang === 'ar') {
    if (mins < 1) return 'الآن';
    if (mins < 60) return `منذ ${mins} د`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `منذ ${hours} س`;
    const days = Math.floor(hours / 24);
    return `منذ ${days} ي`;
  }
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export const LocalMakerDashboard: React.FC<LocalMakerDashboardProps> = ({
  lang,
  dashboard,
  onRefresh,
  onJumpToVisitor,
  onPlayClick,
  onMakerProfileView,
  onMakerContactClick,
  onCreateBusiness,
}) => {
  const copy = UI_COPY[lang];
  const verifiedBusinesses = dashboard.familyBusinesses.filter(
    (b) => (b.verificationStatus ?? 'verified') === 'verified'
  );
  const totalRouteSaves = Object.values(dashboard.routeSaveCounts || {}).reduce(
    (sum, val) => sum + (typeof val === 'number' && Number.isFinite(val) ? val : 0),
    0
  );

  const craftBreakdown = CRAFT_LIST.map((craft) => ({
    id: craft.id,
    label: lang === 'ar' ? craft.shortLabelAr : craft.shortLabel,
    count: (dashboard.craftScanCounts && typeof dashboard.craftScanCounts[craft.id] === 'number')
      ? dashboard.craftScanCounts[craft.id]
      : 0,
  }));

  const maxCraftCount = Math.max(1, ...craftBreakdown.map((c) => c.count || 0));

  return (
    <div className="space-y-8">
      <section className="animate-hero-enter relative rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
        <DatePalmAccent className="hidden sm:block absolute top-1 right-2 w-32 h-32 opacity-45" flip />

        <div className="relative p-5 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
              {copy.dashOverline}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {copy.dashTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#9BA8B5] max-w-2xl">
              {copy.dashDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:bg-[#FAF9F6] dark:hover:bg-[#0B1117]"
            >
              {copy.refreshBtn}
            </button>
            <button
              type="button"
              onClick={onJumpToVisitor}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold hover:opacity-95"
            >
              {copy.backVisitorBtn}
            </button>
          </div>
        </div>
        <SaduTrimDivider compact />
      </section>

      <ScrollReveal delayMs={60}>
        <section
          aria-label={lang === 'ar' ? 'مؤشرات نشاط منصة رمسة' : 'Ramsa platform activity metrics'}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <div className="ramsa-card-tactile rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
              {copy.metricScans}
            </p>
            <p className="font-editorial text-3xl sm:text-4xl font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A] mt-2">
              {dashboard.traditionalSouqScans ?? 0}
            </p>
          </div>

          <div className="ramsa-card-tactile rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
              {copy.metricRoutes}
            </p>
            <p className="font-editorial text-3xl sm:text-4xl font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A] mt-2">
              {totalRouteSaves}
            </p>
          </div>

          <div className="ramsa-card-tactile rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
              {copy.metricBusinesses}
            </p>
            <p className="font-editorial text-3xl sm:text-4xl font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A] mt-2">
              {verifiedBusinesses.length}
            </p>
          </div>
        </section>
      </ScrollReveal>

      <ScrollReveal delayMs={90}>
        <section
          aria-label={lang === 'ar' ? 'مؤشرات التفاعل الفوري للحرف' : 'Live craft view and contact counters'}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <div className="ramsa-card-tactile rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
              {copy.metricCraftViews}
            </p>
            <p className="font-editorial text-3xl sm:text-4xl font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6] mt-2">
              {dashboard.traditionalCraftViews ?? 0}
            </p>
          </div>

          <div className="ramsa-card-tactile rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
              {copy.metricContactClicks}
            </p>
            <p className="font-editorial text-3xl sm:text-4xl font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6] mt-2">
              {dashboard.makerContactClicks ?? 0}
            </p>
          </div>

          <div className="ramsa-card-tactile rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
              {copy.metricVisitClicks}
            </p>
            <p className="font-editorial text-3xl sm:text-4xl font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6] mt-2">
              {dashboard.routeVisitClicks ?? 0}
            </p>
          </div>
        </section>
      </ScrollReveal>

      <ScrollReveal delayMs={60}>
        <section className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                {copy.craftBreakdownOverline}
              </p>
              <h2 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
                {copy.craftBreakdownTitle}
              </h2>
            </div>
            <span className="text-xs text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
              {dashboard.totalBadgesEarned} {lang === 'ar' ? 'أوسمة مكتسبة' : 'badges earned'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3.5">
            {craftBreakdown.map((item) => {
              const pct = Math.round((item.count / maxCraftCount) * 100);
              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-amiri font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                      {item.label}
                    </span>
                    <span className="tabular-nums font-bold text-[#9C6631] dark:text-[#D4A36A]">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#FAF9F6] dark:bg-[#0B1117] overflow-hidden border border-[#E6E2DC] dark:border-[#24313F]">
                    <div
                      className="h-full rounded-full bg-[#7A1C24] dark:bg-[#C95E68]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
              {copy.savedStopsTitle}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {REGIONAL_DESTINATIONS.map((dest) => (
                <div
                  key={dest.id}
                  className="flex items-center justify-between text-sm px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F]"
                >
                  <span className="text-[#1C1917] dark:text-[#EDEAE4] truncate pe-3">
                    {lang === 'ar' ? dest.arabicTitle : dest.title}
                  </span>
                  <span className="tabular-nums font-bold text-[#9C6631] dark:text-[#D4A36A] shrink-0">
                    {dashboard.routeSaveCounts[dest.id] || 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Live Firestore Certificate Recipients & Milestone Tiers Summary */}
      <ScrollReveal delayMs={100}>
        <section
          aria-labelledby="certificate-recipients-heading"
          className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-6 space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                {lang === 'ar'
                  ? 'شهادات الاستكشاف الثقافي · بيانات حية من فايرستور'
                  : 'CULTURAL EXPLORATION CERTIFICATES · LIVE FIRESTORE REGISTRY'}
              </p>
              <h2
                id="certificate-recipients-heading"
                className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1"
              >
                {lang === 'ar' ? 'الحاصلون على الشهادة التراثية' : 'Certificate Recipients'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold tabular-nums text-[#57534E] dark:text-[#9BA8B5]">
              <span className="text-[#1E4632] dark:text-[#7CD4A6]">
                {(dashboard.certificateRecipients || []).filter((r) => r.consentGiven !== false).length}{' '}
                {lang === 'ar' ? 'شهادة مسجلة' : 'recorded'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'ar' ? 'المستوى ٤:' : 'Tier 4:'}{' '}
                {dashboard.milestoneUnlockCounts?.tier4 ?? 0}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'ar' ? 'المستوى ٨:' : 'Tier 8:'}{' '}
                {dashboard.milestoneUnlockCounts?.tier8 ?? 0}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'ar' ? 'المستوى ١٢:' : 'Tier 12:'}{' '}
                {dashboard.milestoneUnlockCounts?.tier12 ?? 0}
              </span>
            </div>
          </div>

          {(() => {
            const consented = (dashboard.certificateRecipients || []).filter(
              (r) => r.consentGiven !== false
            );
            if (consented.length === 0) {
              return (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-6 text-center text-sm text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'لم تُسجّل أي شهادة بعد. تفتح الشهادة للزوار بعد إتمام جميع الورش الاثنتي عشرة (١٢ / ١٢).'
                    : 'No certificate recipients recorded yet. Visitors unlock and save their certificate after completing all 12/12 heritage milestones.'}
                </div>
              );
            }
            return (
              <div className="divide-y divide-[#E6E2DC] dark:divide-[#24313F]">
                {consented.map((recipient) => {
                const formattedDate = (() => {
                  try {
                    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-AE' : 'en-GB', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    }).format(new Date(recipient.completionDateIso));
                  } catch {
                    return recipient.completionDateIso.slice(0, 10);
                  }
                })();

                return (
                  <div
                    key={recipient.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                        {recipient.displayName}
                      </h3>
                      <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-[#1E4632] dark:text-[#7CD4A6] tabular-nums">
                          {lang === 'ar'
                            ? `${recipient.milestonesCompleted}/${recipient.totalMilestones} أوسمة مكتملة`
                            : recipient.milestoneStatus}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {lang === 'ar'
                            ? `${recipient.exploredCraftsCount} حرفة`
                            : `${recipient.exploredCraftsCount} crafts`}
                        </span>
                        {recipient.savedRoutesCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {lang === 'ar'
                                ? `${recipient.savedRoutesCount} محطات مسار`
                                : `${recipient.savedRoutesCount} route stops`}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="text-xs tabular-nums text-[#9C6631] dark:text-[#D4A36A] font-medium shrink-0 sm:text-end">
                      <span>{formattedDate}</span>
                      <span className="mx-1.5 text-[#57534E] dark:text-[#9BA8B5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#57534E] dark:text-[#9BA8B5]">
                        {formatRelativeTime(recipient.completionDateIso, lang)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </section>
      </ScrollReveal>

      <FamilyBusinessesSection
        lang={lang}
        businesses={dashboard.familyBusinesses}
        onPlayClick={onPlayClick}
        onCreateBusiness={onCreateBusiness}
        defaultFormOpen={true}
        showStats={true}
        makerStats={dashboard.makerStats}
        onMakerProfileView={onMakerProfileView}
        onMakerContactClick={onMakerContactClick}
      />
    </div>
  );
};
