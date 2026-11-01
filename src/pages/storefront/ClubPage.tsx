import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import PageTransition from '../../components/layout/PageTransition';
import ClubCard3D from '../../components/club/ClubCard3D';
import ClubAdvanceRequestModal from '../../components/modals/ClubAdvanceRequestModal';
import { DiaTextReveal } from '../../components/ui/dia-text-reveal';
import {
  DEFAULT_CLUB_SETTINGS,
  formatClubTemplate,
  getClubSettings,
  getLocalClubSettings,
} from '../../services/clubSettings.service';

const EASE = [0.22, 1, 0.36, 1] as const;

export default function ClubPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  const { data: club } = useQuery({
    queryKey: ['club-settings'],
    queryFn: getClubSettings,
    initialData: () => getLocalClubSettings() ?? undefined,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  const activeClub = club ?? DEFAULT_CLUB_SETTINGS;
  const isReady = Boolean(club);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: none), (pointer: coarse)');
    const sync = () => setIsTouch(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const badgeText = formatClubTemplate(
    activeClub.badgeText || 'Limited to {count} membership cards',
    activeClub.remainingCards,
    activeClub.totalCards
  );

  const introText = formatClubTemplate(
    activeClub.intro,
    activeClub.remainingCards,
    activeClub.totalCards
  );
  const scarcityText = formatClubTemplate(
    activeClub.scarcity,
    activeClub.remainingCards,
    activeClub.totalCards
  );
  const acquisitionDesc = formatClubTemplate(
    activeClub.acquisitionDescription,
    activeClub.remainingCards,
    activeClub.totalCards
  );

  const visiblePrivileges = (activeClub.privileges || []).filter((p) => p.enabled !== false);
  const visibleAcquisitions = (activeClub.acquisitionCards || []).filter((c) => c.enabled !== false);

  return (
    <>
      <PageTransition />

      <div className="relative w-full pt-28 md:pt-36 pb-28 md:pb-40 px-4 sm:px-6 md:px-12 overflow-hidden">
        {/* Ambient Top Spotlight — no CSS blur filter on touch (scroll thrash) */}
        <div
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[800px] h-[600px] pointer-events-none rounded-full opacity-40"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(178,133,88,0.4) 0%, rgba(44,14,17,0.5) 50%, transparent 80%)',
            filter: isTouch ? undefined : 'blur(140px)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1300px] mx-auto">
          {/* ===================== HERO HEADER ===================== */}
          <div className="flex flex-col items-center text-center w-full max-w-5xl mx-auto">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: isReady ? 1 : 0, y: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className={`mb-6 text-[10px] sm:text-[11px] uppercase tracking-[0.32em] text-[#C9A86A]/80 font-light transition-opacity duration-300 ${
                isReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {badgeText}
            </motion.p>

            <h1 className="font-heading w-full whitespace-nowrap uppercase font-light tracking-tighter text-white leading-none text-[clamp(1.35rem,6.2vw,5.25rem)]">
              <DiaTextReveal
                text={activeClub.name || 'Cardinal Arthur Club'}
                textColor="#ffffff"
                colors={['#ffffff', '#ffffff', '#ffffff']}
                duration={1.8}
                delay={0.1}
                once={true}
              />
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
              className="font-serif italic text-lg sm:text-xl md:text-2xl text-[#E5C9A4] tracking-wide mt-5 md:mt-6"
            >
              {activeClub.tagline}
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: isReady ? 1 : 0, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
              className={`text-white/60 text-sm sm:text-base md:text-lg font-light leading-relaxed mt-6 max-w-2xl transition-opacity duration-300 ${
                isReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {introText}
            </motion.p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: isReady ? 1 : 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className={`mt-5 text-white/40 text-xs sm:text-sm font-light tracking-wide max-w-xl transition-opacity duration-300 ${
                isReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {scarcityText}
            </motion.p>
          </div>

          {/* ===================== THE 3D CARD SHOWCASE ===================== */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: EASE }}
            className="mt-14 md:mt-20 flex flex-col items-center"
          >
            <div className="w-full max-w-[560px]">
              <ClubCard3D interactive={true} allowFlipOnClick={true} />
            </div>
          </motion.div>

          {/* ===================== CARD SPECS BAR ===================== */}
          {activeClub.specs && activeClub.specs.length > 0 && (
            <div
              className={`mt-16 md:mt-24 grid grid-cols-2 ${
                activeClub.specs.length > 2 ? 'sm:grid-cols-4' : 'sm:grid-cols-2'
              } gap-4 md:gap-6 border-y border-white/[0.08] py-8 transition-opacity duration-300 ${
                isReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {activeClub.specs.map((spec) => (
                <div key={spec.label} className="flex flex-col items-center text-center px-2">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-white/40 mb-1 font-mono">
                    {spec.label}
                  </span>
                  <span className="text-sm sm:text-base font-light text-white tracking-wide">
                    {formatClubTemplate(spec.value, activeClub.remainingCards, activeClub.totalCards)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* ===================== MEMBERSHIP PRIVILEGES ===================== */}
          {visiblePrivileges.length > 0 && (
            <div className="mt-24 md:mt-36">
              <div className="text-center mb-12 md:mb-14">
                <p className="text-[11px] uppercase tracking-[0.28em] text-primary font-medium mb-3">
                  {activeClub.privilegesBadge || 'Membership Privileges'}
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl uppercase font-light tracking-tighter text-white">
                  {activeClub.privilegesTitle || 'What Membership Unlocks'}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                {visiblePrivileges.map((privilege) => (
                  <article
                    key={privilege.id || privilege.number}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#B28558]/25 p-6 sm:p-7 shadow-[inset_0_1px_0_rgba(255,235,200,0.14),0_12px_40px_-20px_rgba(0,0,0,0.65)] md:hover:border-[#C9A86A]/45 md:transition-[border-color] md:duration-300"
                    style={{
                      background:
                        'linear-gradient(145deg, #2a1618 0%, #1a1210 48%, #12100e 100%)',
                    }}
                  >
                    <div
                      className="pointer-events-none absolute -right-10 top-0 h-28 w-28 rounded-full"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(178,133,88,0.22) 0%, transparent 70%)',
                      }}
                      aria-hidden="true"
                    />

                    <span className="relative text-xs tracking-[0.18em] text-[#E5C9A4] mb-4 font-medium">
                      {privilege.number}
                    </span>

                    <h3 className="relative font-heading text-xl uppercase font-light tracking-tight text-white mb-3 leading-snug md:group-hover:text-[#F4E4CC] md:transition-colors md:duration-300">
                      {privilege.title}
                    </h3>

                    {privilege.description && (
                      <p className="relative text-white/75 text-sm font-light leading-relaxed">
                        {formatClubTemplate(privilege.description, activeClub.remainingCards, activeClub.totalCards)}
                      </p>
                    )}

                    {privilege.details && privilege.details.length > 0 && (
                      <ul className="relative space-y-3.5 mt-3">
                        {privilege.details.map((detail, idx) => (
                          <li
                            key={detail.label || idx}
                            className="text-sm font-light leading-relaxed pl-3 border-l border-[#B28558]/45"
                          >
                            <span className="text-[#E5C9A4] block mb-0.5">{detail.label}</span>
                            <span className="text-white/70">
                              {formatClubTemplate(detail.text, activeClub.remainingCards, activeClub.totalCards)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* ===================== HOW TO JOIN (ACQUISITION) ===================== */}
          {visibleAcquisitions.length > 0 && (
            <div className="mt-28 md:mt-40">
              <div className="text-center mb-12 md:mb-16">
                <p className="text-[11px] uppercase tracking-[0.32em] text-primary font-semibold mb-3">
                  {activeClub.acquisitionBadge || 'Acquisition'}
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl uppercase font-light tracking-tight text-white">
                  {activeClub.acquisitionTitle || 'How To Secure Your Card'}
                </h2>
                {acquisitionDesc && (
                  <p className="text-white/50 text-sm sm:text-base font-light mt-3 max-w-md mx-auto">
                    {acquisitionDesc}
                  </p>
                )}
              </div>

              <div
                className={`grid grid-cols-1 ${
                  visibleAcquisitions.length > 1 ? 'md:grid-cols-2' : 'max-w-xl'
                } gap-6 md:gap-8 max-w-4xl mx-auto`}
              >
                {visibleAcquisitions.map((path, idx) => {
                  const isAdvance = path.id === 'advance' || path.actionType === 'modal';

                  return (
                    <div
                      key={path.id || idx}
                      className={`group relative overflow-hidden rounded-3xl p-8 md:p-10 flex flex-col justify-between ${
                        isAdvance
                          ? 'border border-[#B28558]/45 shadow-[inset_0_1px_0_rgba(255,235,200,0.16),0_18px_50px_-20px_rgba(44,14,17,0.85)] md:hover:border-[#C9A86A]/65'
                          : 'border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_14px_40px_-20px_rgba(0,0,0,0.55)] md:hover:border-white/30'
                      } md:transition-[border-color] md:duration-300`}
                      style={{
                        background: isAdvance
                          ? 'linear-gradient(145deg, #2e171a 0%, #1a1210 50%, #12100e 100%)'
                          : 'linear-gradient(145deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.02) 100%)',
                      }}
                    >
                      <div
                        className="pointer-events-none absolute -right-12 -top-10 h-36 w-36 rounded-full"
                        style={{
                          background: isAdvance
                            ? 'radial-gradient(circle, rgba(178,133,88,0.28) 0%, transparent 70%)'
                            : 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)',
                        }}
                        aria-hidden="true"
                      />

                      <div className="relative">
                        <div className="flex items-center justify-between mb-4">
                          <span
                            className={`text-[10px] uppercase tracking-[0.24em] font-semibold px-3 py-1 rounded-full ${
                              isAdvance
                                ? 'bg-[#B28558] text-[#1A1612]'
                                : 'bg-white/12 text-white/75'
                            }`}
                          >
                            {path.badge}
                          </span>
                          {path.tierLabel && (
                            <span className="text-xs text-white/40 font-mono">
                              {path.tierLabel}
                            </span>
                          )}
                        </div>

                        <h3 className="font-heading text-2xl sm:text-3xl uppercase font-light text-white tracking-tight mb-2 md:transition-colors md:duration-300 md:group-hover:text-[#F4E4CC]">
                          {path.title}
                        </h3>

                        <div className="my-6">
                          <span className="font-heading text-3xl sm:text-4xl font-normal text-white">
                            {path.price}
                          </span>
                          {path.priceNote && (
                            <p className="text-xs text-white/55 tracking-wide mt-1">
                              {formatClubTemplate(path.priceNote, activeClub.remainingCards, activeClub.totalCards)}
                            </p>
                          )}
                        </div>

                        {path.perks && path.perks.length > 0 && (
                          <ul className="space-y-3.5 mb-8">
                            {path.perks.map((perk, perkIdx) => (
                              <li
                                key={perkIdx}
                                className="flex items-start gap-3 text-sm text-white/75 font-light"
                              >
                                <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                <span>{formatClubTemplate(perk, activeClub.remainingCards, activeClub.totalCards)}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {path.actionType === 'modal' ? (
                        <button
                          type="button"
                          onClick={() => setIsModalOpen(true)}
                          className="relative w-full py-4 rounded-full font-medium text-xs uppercase tracking-[0.2em] bg-gradient-to-r from-[#D4AF6A] to-[#B28558] text-[#1A1612] shadow-[0_8px_24px_-8px_rgba(178,133,88,0.65)] hover:brightness-110 active:scale-[0.97] active:brightness-95 transition-[filter,transform] duration-200 cursor-pointer flex items-center justify-center gap-2 group/btn touch-manipulation [-webkit-tap-highlight-color:transparent]"
                        >
                          <span>{path.buttonText || 'Request Advance Card'}</span>
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                        </button>
                      ) : (
                        <Link
                          to={path.actionLink || '/marketplace'}
                          className="relative w-full py-4 rounded-full font-medium text-xs uppercase tracking-[0.2em] bg-white/[0.08] hover:bg-white/[0.16] text-white border border-white/20 hover:border-white/35 active:scale-[0.97] active:bg-white/[0.12] transition-[background-color,border-color,transform] duration-200 flex items-center justify-center gap-2 cursor-pointer group/btn touch-manipulation [-webkit-tap-highlight-color:transparent]"
                        >
                          <span>{path.buttonText || 'Explore Fragrances'}</span>
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <ClubAdvanceRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
