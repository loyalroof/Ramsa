import React from 'react';
import { Award, CheckCircle2, Compass, Lock, Mail, Play } from 'lucide-react';
import { CRAFT_BADGES, CRAFT_LIST } from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import type { CraftCursorId, CraftId } from '../types';
import { CraftBadgeArtwork, DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';
import { CulturalCertificate } from './CulturalCertificate';
import { FamilyHeritagePostcardStudio } from './FamilyHeritagePostcardStudio';
import { HeritageCursorStudio } from './HeritageCursorStudio';
import { ScrollReveal } from './ScrollReveal';

interface MyBadgesViewProps {
  lang: Lang;
  isNightMode: boolean;
  earnedBadgeIds: CraftId[];
  savedRouteIds: string[];
  activeCraftCursor: CraftCursorId;
  selectedPostcardCraftId: CraftId;
  certificateDisplayName?: string;
  certificateClaimedAt?: string;
  isNameLocked: boolean;
  isCurrentNameSynced: boolean;
  hasConsent?: boolean;
  onSelectCraftCursor: (cursorId: CraftCursorId) => void;
  onSelectPostcardCraftId: (craftId: CraftId) => void;
  onPlayCraftGame: (craftId: CraftId) => void;
  onPlayClick: () => void;
  onSaveCertificate: (displayName: string, consentAgreed?: boolean) => Promise<void>;
  onBackToVisitor: () => void;
}

export const MyBadgesView: React.FC<MyBadgesViewProps> = ({
  lang,
  isNightMode,
  earnedBadgeIds,
  savedRouteIds,
  activeCraftCursor,
  selectedPostcardCraftId,
  certificateDisplayName,
  certificateClaimedAt,
  isNameLocked,
  isCurrentNameSynced,
  hasConsent,
  onSelectCraftCursor,
  onSelectPostcardCraftId,
  onPlayCraftGame,
  onPlayClick,
  onSaveCertificate,
  onBackToVisitor,
}) => {
  const copy = UI_COPY[lang];
  const totalCount = CRAFT_LIST.length;
  const earnedCount = CRAFT_LIST.filter((c) => earnedBadgeIds.includes(c.id)).length;
  const progressPct = Math.min(100, Math.round((earnedCount / totalCount) * 100));

  const milestone4Unlocked = earnedCount >= 4;
  const milestone8Unlocked = earnedCount >= 8;
  const milestone12Unlocked = earnedCount >= 12;

  const activeExplorerTitle = milestone12Unlocked
    ? lang === 'ar'
      ? 'حائز على شهادة الاستكشاف الثقافي'
      : '12/12 Cultural & Heritage Explorer'
    : milestone8Unlocked
      ? lang === 'ar'
        ? 'رائد السوق والحرف'
        : 'Souq & Craft Pathfinder'
      : milestone4Unlocked
        ? lang === 'ar'
          ? 'مستكشف الظفرة'
          : 'Al Dhafra Explorer'
        : lang === 'ar'
          ? 'بداية الرحلة التراثية'
          : 'Heritage Journey Started';

  const milestoneTiers = [
    {
      threshold: 4,
      unlocked: milestone4Unlocked,
      title: lang === 'ar' ? 'لقب مستكشف الظفرة' : 'Al Dhafra Explorer Title',
      subtitle: lang === 'ar' ? 'المستوى الأول · ٤ / ١٢' : 'Tier 1 · 4 of 12 Milestones',
      reward:
        lang === 'ar'
          ? 'فتح لقب مستكشف الظفرة المميّز تقديراً لاكتشاف أول ٤ حرف تراثية.'
          : 'Unlocks the Al Dhafra Explorer title recognizing your first four hands-on Souq craft workshops.',
      icon: Compass,
    },
    {
      threshold: 8,
      unlocked: milestone8Unlocked,
      title: lang === 'ar' ? 'وسام رائد السوق والحرف' : 'Souq & Craft Pathfinder Honor',
      subtitle: lang === 'ar' ? 'المستوى الثاني · ٨ / ١٢' : 'Tier 2 · 8 of 12 Milestones',
      reward:
        lang === 'ar'
          ? 'يفتح استوديو البطاقة التراثية للعائلة لتصميم وإهداء بطاقات السدو الرقمية بالحكم الإماراتية.'
          : 'Unlocks the Family Heritage Postcard Studio to craft and share Al-Sadu framed proverbs with loved ones.',
      icon: Award,
    },
    {
      threshold: 12,
      unlocked: milestone12Unlocked,
      title:
        lang === 'ar'
          ? 'شهادة الاستكشاف الثقافي والتراثي'
          : 'Cultural & Heritage Certificate',
      subtitle: lang === 'ar' ? 'المستوى الختامي · ١٢ / ١٢' : 'Final Tier · 12 of 12 Milestones',
      reward:
        lang === 'ar'
          ? 'تُفتح الشهادة الكاملة بنقوش السدو الهندسية وقابلية الطباعة بعد إتمام ١٢/١٢ فقط.'
          : 'Unlocks your Al-Sadu framed Certificate of Cultural & Heritage Exploration strictly upon 12/12 completion.',
      icon: milestone12Unlocked ? CheckCircle2 : Lock,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Summary Card */}
      <section className="print:hidden animate-hero-enter relative rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
        <DatePalmAccent className="hidden sm:block absolute top-1 right-2 w-32 h-32 opacity-45" flip />

        <div className="relative p-5 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
              {lang === 'ar' ? 'سجل الأوسمة التراثية · الظفرة' : 'AL DHAFRA HERITAGE CREDENTIALS'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {copy.myBadgesTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#9BA8B5]">
              {copy.myBadgesDesc}
            </p>
            <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] pt-1">
              {lang === 'ar' ? 'المستوى الحالي: ' : 'Current Standing: '}
              {activeExplorerTitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A]" />
              <span className="text-sm font-bold tabular-nums text-[#1C1917] dark:text-[#EDEAE4]">
                {earnedCount} / {totalCount}
              </span>
              <span className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                {lang === 'ar' ? 'أوسمة مفتوحة' : 'Unlocked'}
              </span>
            </div>

            <button
              type="button"
              onClick={onBackToVisitor}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold hover:opacity-95"
            >
              {copy.backVisitorBtn}
            </button>
          </div>
        </div>
        <SaduTrimDivider compact />
      </section>

      {/* Milestone Progression Bar & 4 / 8 / 12 Tiers */}
      <section
        aria-labelledby="milestone-progression-heading"
        className="print:hidden rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
              {lang === 'ar' ? 'تدرج الإنجاز · ٤ · ٨ · ١٢' : 'MILESTONE PROGRESSION · 4 · 8 · 12'}
            </p>
            <h2
              id="milestone-progression-heading"
              className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-0.5"
            >
              {lang === 'ar'
                ? 'رحلتك من مستكشف الظفرة إلى الشهادة التراثية'
                : 'Path from Explorer to Cultural Certificate'}
            </h2>
          </div>
          <p className="text-xs font-semibold tabular-nums text-[#57534E] dark:text-[#9BA8B5]">
            {lang === 'ar'
              ? `${earnedCount} من ${totalCount} ورش مكتملة (${progressPct}%)`
              : `${earnedCount} of ${totalCount} completed (${progressPct}%)`}
          </p>
        </div>

        {/* Continuous Milestone Progress Bar with 4, 8, 12 Markers */}
        <div className="space-y-2">
          <div className="relative h-3 w-full rounded-full bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1E4632] dark:bg-[#266346] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-3 text-[11px] font-semibold tabular-nums text-[#57534E] dark:text-[#9BA8B5]">
            <span className={milestone4Unlocked ? 'text-[#1E4632] dark:text-[#7CD4A6]' : ''}>
              {lang === 'ar' ? '٤ / ١٢ · مستكشف' : '4/12 · Explorer'}
            </span>
            <span
              className={`text-center ${
                milestone8Unlocked ? 'text-[#1E4632] dark:text-[#7CD4A6]' : ''
              }`}
            >
              {lang === 'ar' ? '٨ / ١٢ · رائد' : '8/12 · Pathfinder'}
            </span>
            <span
              className={`text-end ${
                milestone12Unlocked ? 'text-[#7A1C24] dark:text-[#E2858D]' : ''
              }`}
            >
              {lang === 'ar' ? '١٢ / ١٢ · الشهادة' : '12/12 · Certificate'}
            </span>
          </div>
        </div>

        {/* 3 Milestone Tier Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {milestoneTiers.map((tier) => {
            const Icon = tier.icon;
            const currentTowardsTier = Math.min(earnedCount, tier.threshold);
            const remainingForTier = Math.max(0, tier.threshold - earnedCount);
            return (
              <div
                key={tier.threshold}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  tier.unlocked
                    ? 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#1E4632]/45 dark:border-[#266346]/65'
                    : 'bg-[#FAF9F6]/60 dark:bg-[#0B1117]/60 border-[#E6E2DC] dark:border-[#24313F]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                      {tier.subtitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        tier.unlocked
                          ? 'text-[#1E4632] dark:text-[#7CD4A6]'
                          : 'text-[#57534E] dark:text-[#9BA8B5]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {tier.unlocked
                          ? lang === 'ar'
                            ? 'مفتوح'
                            : 'Unlocked'
                          : lang === 'ar'
                            ? `${currentTowardsTier}/${tier.threshold}`
                            : `${currentTowardsTier}/${tier.threshold}`}
                      </span>
                    </span>
                  </div>

                  <h3 className="font-editorial text-lg font-bold text-[#7A1C24] dark:text-[#E2858D]">
                    {tier.title}
                  </h3>

                  <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                    {tier.reward}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-between text-xs">
                  {tier.unlocked ? (
                    tier.threshold === 4 ? (
                      <a
                        href="#craft-cursor-studio-section"
                        onClick={onPlayClick}
                        className="font-semibold text-[#1E4632] dark:text-[#7CD4A6] hover:underline"
                      >
                        {lang === 'ar' ? 'تخصيص مؤشر الحرف ↓' : 'Customize Craft Cursor ↓'}
                      </a>
                    ) : tier.threshold === 8 ? (
                      <a
                        href="#family-postcard-studio-section"
                        onClick={onPlayClick}
                        className="font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:underline"
                      >
                        {lang === 'ar' ? 'إنشاء بطاقة تراثية للعائلة ↓' : 'Create Family Postcard ↓'}
                      </a>
                    ) : tier.threshold === 12 ? (
                      <a
                        href="#heritage-certificate-section"
                        onClick={onPlayClick}
                        className="font-semibold text-[#7A1C24] dark:text-[#E2858D] hover:underline"
                      >
                        {lang === 'ar' ? 'عرض وطباعة الشهادة ↓' : 'View & Print Certificate ↓'}
                      </a>
                    ) : (
                      <span className="font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                        {lang === 'ar' ? 'تم تحقيق هذا المستوى' : 'Milestone achieved'}
                      </span>
                    )
                  ) : (
                    <span className="text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
                      {lang === 'ar'
                        ? `باقي ${remainingForTier} أوسمة للفتح`
                        : `${remainingForTier} more ${
                            remainingForTier === 1 ? 'badge' : 'badges'
                          } to unlock`}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tier 1 Unlock (4/12): Heritage Craft Cursor Studio */}
      <HeritageCursorStudio
        lang={lang}
        earnedCount={earnedCount}
        activeCursor={activeCraftCursor}
        onSelectCursor={onSelectCraftCursor}
        onPlayClick={onPlayClick}
      />

      {/* Tier 2 Unlock (8/12): Family Heritage Postcard Studio */}
      <FamilyHeritagePostcardStudio
        lang={lang}
        isNightMode={isNightMode}
        earnedBadgeIds={earnedBadgeIds}
        selectedCraftId={selectedPostcardCraftId}
        onSelectCraftId={onSelectPostcardCraftId}
        onPlayClick={onPlayClick}
      />

      {/* Cultural & Heritage Exploration Certificate (Strictly Locked Until 12/12) */}
      <CulturalCertificate
        lang={lang}
        isNightMode={isNightMode}
        earnedCount={earnedCount}
        savedRouteIds={savedRouteIds}
        savedDisplayName={certificateDisplayName}
        claimedAtIso={certificateClaimedAt}
        isNameLocked={isNameLocked}
        isCurrentNameSynced={isCurrentNameSynced}
        hasConsent={hasConsent}
        onPlayClick={onPlayClick}
        onSaveCertificate={onSaveCertificate}
      />

      {/* 12 Craft Badges Collection */}
      <section
        aria-label={copy.myBadgesTitle}
        className="print:hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        {CRAFT_LIST.map((craft, idx) => {
          const badge = CRAFT_BADGES[craft.id];
          const isUnlocked = earnedBadgeIds.includes(craft.id);

          return (
            <ScrollReveal key={craft.id} delayMs={(idx % 6) * 55} className="h-full">
              <article
                className={`ramsa-card-tactile h-full rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isUnlocked
                    ? 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#1E4632]/40 dark:border-[#266346]/60'
                    : 'bg-[#FFFFFF]/80 dark:bg-[#131B24]/80 border-[#E6E2DC] dark:border-[#24313F]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="shrink-0">
                    <CraftBadgeArtwork craftId={craft.id} locked={!isUnlocked} size={74} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      {isUnlocked ? (
                        <span className="text-[#1E4632] dark:text-[#7CD4A6] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'ar' ? 'وسام مكتسب' : 'Unlocked'}</span>
                        </span>
                      ) : (
                        <span className="text-[#57534E] dark:text-[#9BA8B5] inline-flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'ar' ? 'مغلق بعد' : 'Not Yet Earned'}</span>
                        </span>
                      )}
                      <span aria-hidden="true" className="text-[#57534E] dark:text-[#9BA8B5]">
                        ·
                      </span>
                      <span className={lang === 'ar' ? "font-readex-craft font-normal text-[#9C6631] dark:text-[#D4A36A] truncate" : "font-serif font-medium text-[#9C6631] dark:text-[#D4A36A] truncate"}>
                        {lang === 'ar' ? craft.shortLabelAr : craft.shortLabel}
                      </span>
                    </p>

                    <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#7A1C24] dark:text-[#E2858D] leading-snug">
                      {lang === 'ar' ? badge.arabicTitle : badge.title}
                    </h2>

                    <p className="text-xs font-medium text-[#57534E] dark:text-[#9BA8B5]">
                      {lang === 'ar' ? badge.arabicSubtitle : badge.subtitle}
                    </p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]/90">
                  {lang === 'ar' ? badge.arabicDescription : badge.description}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPlayCraftGame(craft.id)}
                    className={`ramsa-btn-tactile min-h-[44px] flex-1 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                      isUnlocked
                        ? 'border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#7A1C24] dark:hover:border-[#E2858D]'
                        : 'bg-[#1E4632] dark:bg-[#266346] text-white hover:opacity-95'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isUnlocked
                        ? lang === 'ar'
                          ? 'أعد لعب التحدي'
                          : 'Replay Craft Game'
                        : lang === 'ar'
                          ? 'العب لفتح الوسام'
                          : 'Play Craft Game to Earn'}
                    </span>
                  </button>

                  {isUnlocked && milestone8Unlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        onPlayClick();
                        onSelectPostcardCraftId(craft.id);
                        document
                          .getElementById('family-postcard-studio-section')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="ramsa-btn-tactile min-h-[44px] px-3.5 py-2 rounded-xl border border-[#9C6631]/45 dark:border-[#D4A36A]/50 bg-[#FAF9F6] dark:bg-[#0B1117] text-[#9C6631] dark:text-[#D4A36A] hover:border-[#7A1C24] dark:hover:border-[#E2858D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'بطاقة للعائلة' : 'Postcard'}</span>
                    </button>
                  )}
                </div>
              </article>
            </ScrollReveal>
          );
        })}
      </section>
    </div>
  );
};
