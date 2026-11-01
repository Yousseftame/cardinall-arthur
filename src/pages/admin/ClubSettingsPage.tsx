import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Crown,
  Sparkles,
  Save,
  RefreshCw,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  Minus,
  Check,
  Layers,
  FileText,
  Sliders,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '../../lib/utils';
import { StatCard, StatGrid } from '../../components/ui/StatCard';
import ConfirmationModal from '../../components/modals/ConfirmationModal';
import { adminListQueryOptions } from '../../lib/adminQuery';
import {
  DEFAULT_CLUB_SETTINGS,
  formatClubTemplate,
  getClubSettings,
  getLocalClubSettings,
  updateClubSettings,
  type ClubAcquisitionCard,
  type ClubPrivilegeItem,
  type ClubSettingsRecord,
} from '../../services/clubSettings.service';

export const ADMIN_CLUB_SETTINGS_QUERY_KEY = ['admin-club-settings'] as const;
export const STOREFRONT_CLUB_SETTINGS_QUERY_KEY = ['club-settings'] as const;

type ActiveTab = 'cards' | 'privileges' | 'acquisition' | 'hero';

function cloneClubSettings(source: ClubSettingsRecord): ClubSettingsRecord {
  return {
    ...source,
    specs: (source.specs || []).map((s) => ({ ...s })),
    privileges: (source.privileges || []).map((p) => ({
      ...p,
      description: p.description || '',
      details: (p.details || []).map((d) => ({ ...d })),
    })),
    acquisitionCards: (source.acquisitionCards || []).map((c) => ({
      ...c,
      actionLink: c.actionLink || '',
      perks: [...(c.perks || [])],
    })),
  };
}

export default function ClubSettingsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ActiveTab>('cards');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [formData, setFormData] = useState<ClubSettingsRecord | null>(null);

  const { data: initial, isLoading, isFetching, refetch } = useQuery({
    queryKey: ADMIN_CLUB_SETTINGS_QUERY_KEY,
    queryFn: getClubSettings,
    initialData: () => getLocalClubSettings() ?? undefined,
    ...adminListQueryOptions,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (initial) {
      setFormData(cloneClubSettings(initial));
    }
  }, [initial]);

  const saveMutation = useMutation({
    mutationFn: (payload: ClubSettingsRecord) => updateClubSettings(payload),
    onSuccess: (saved) => {
      queryClient.setQueryData(ADMIN_CLUB_SETTINGS_QUERY_KEY, saved);
      queryClient.invalidateQueries({ queryKey: STOREFRONT_CLUB_SETTINGS_QUERY_KEY });
      setFormData(cloneClubSettings(saved));
      toast.success('Club settings saved successfully');
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Failed to save Club settings.';
      toast.error(message);
    },
  });

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData) return;
    saveMutation.mutate(formData);
  };

  const handleResetDefaults = () => {
    setFormData(cloneClubSettings(DEFAULT_CLUB_SETTINGS));
    setResetConfirmOpen(false);
    toast.success('Reset to defaults (click Save to apply to database)');
  };

  // Quick adjustment for the total edition cards (applies everywhere)
  const adjustCardCount = (delta: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const nextCount = Math.max(1, prev.totalCards + delta);
      const wasEqual = prev.remainingCards === prev.totalCards;
      return {
        ...prev,
        totalCards: nextCount,
        remainingCards: wasEqual ? nextCount : Math.min(prev.remainingCards, nextCount),
      };
    });
  };

  // Quick -1 / +1 remaining counter stepper (when customer claims a card)
  const adjustRemaining = (delta: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const nextRemaining = Math.max(0, Math.min(prev.totalCards, (prev.remainingCards ?? prev.totalCards) + delta));
      return { ...prev, remainingCards: nextRemaining };
    });
  };

  // Privileges manipulation helpers
  const togglePrivilegeEnabled = (index: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const privileges = [...prev.privileges];
      privileges[index] = {
        ...privileges[index],
        enabled: !privileges[index].enabled,
      };
      return { ...prev, privileges };
    });
  };

  const updatePrivilegeField = <K extends keyof ClubPrivilegeItem>(
    index: number,
    field: K,
    value: ClubPrivilegeItem[K]
  ) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const privileges = [...prev.privileges];
      privileges[index] = { ...privileges[index], [field]: value };
      return { ...prev, privileges };
    });
  };

  const movePrivilege = (index: number, direction: 'up' | 'down') => {
    setFormData((prev) => {
      if (!prev) return prev;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.privileges.length) return prev;
      const list = [...prev.privileges];
      const [item] = list.splice(index, 1);
      list.splice(targetIndex, 0, item);
      return { ...prev, privileges: list };
    });
  };

  const addPrivilege = () => {
    setFormData((prev) => {
      if (!prev) return prev;
      const nextNum = String(prev.privileges.length + 1).padStart(2, '0');
      const newPrivilege: ClubPrivilegeItem = {
        id: `priv-${Date.now()}`,
        number: nextNum,
        title: 'NEW PRIVILEGE',
        icon: 'crown',
        description: 'Description of the exclusive privilege.',
        details: [],
        enabled: true,
      };
      return { ...prev, privileges: [...prev.privileges, newPrivilege] };
    });
  };

  const deletePrivilege = (index: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const privileges = prev.privileges.filter((_, i) => i !== index);
      return { ...prev, privileges };
    });
  };

  const addPrivilegeDetail = (privilegeIndex: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const privileges = [...prev.privileges];
      const target = { ...privileges[privilegeIndex] };
      const details = [...(target.details || [])];
      details.push({ label: 'Benefit tier', text: 'Detail explanation.' });
      target.details = details;
      privileges[privilegeIndex] = target;
      return { ...prev, privileges };
    });
  };

  const updatePrivilegeDetail = (
    privilegeIndex: number,
    detailIndex: number,
    field: 'label' | 'text',
    val: string
  ) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const privileges = [...prev.privileges];
      const target = { ...privileges[privilegeIndex] };
      if (!target.details) return prev;
      const details = [...target.details];
      details[detailIndex] = { ...details[detailIndex], [field]: val };
      target.details = details;
      privileges[privilegeIndex] = target;
      return { ...prev, privileges };
    });
  };

  const deletePrivilegeDetail = (privilegeIndex: number, detailIndex: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const privileges = [...prev.privileges];
      const target = { ...privileges[privilegeIndex] };
      if (!target.details) return prev;
      target.details = target.details.filter((_, idx) => idx !== detailIndex);
      privileges[privilegeIndex] = target;
      return { ...prev, privileges };
    });
  };

  // Acquisition cards helpers
  const toggleAcquisitionEnabled = (index: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const cards = [...prev.acquisitionCards];
      cards[index] = { ...cards[index], enabled: !cards[index].enabled };
      return { ...prev, acquisitionCards: cards };
    });
  };

  const updateAcquisitionField = <K extends keyof ClubAcquisitionCard>(
    index: number,
    field: K,
    value: ClubAcquisitionCard[K]
  ) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const cards = [...prev.acquisitionCards];
      cards[index] = { ...cards[index], [field]: value };
      return { ...prev, acquisitionCards: cards };
    });
  };

  const addAcquisitionCard = () => {
    setFormData((prev) => {
      if (!prev) return prev;
      const newCard: ClubAcquisitionCard = {
        id: `acq-${Date.now()}`,
        badge: 'Tier',
        tierLabel: `Tier 0${prev.acquisitionCards.length + 1}`,
        title: 'New Acquisition Tier',
        price: '1,000 EGP',
        priceNote: 'Membership request note',
        perks: ['Card privilege 1', 'Card privilege 2'],
        buttonText: 'Request Card',
        actionType: 'modal',
        actionLink: '',
        enabled: true,
      };
      return { ...prev, acquisitionCards: [...prev.acquisitionCards, newCard] };
    });
  };

  const deleteAcquisitionCard = (index: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        acquisitionCards: prev.acquisitionCards.filter((_, i) => i !== index),
      };
    });
  };

  const addPerk = (cardIndex: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const cards = [...prev.acquisitionCards];
      const card = { ...cards[cardIndex] };
      card.perks = [...(card.perks || []), 'New privilege perk bullet'];
      cards[cardIndex] = card;
      return { ...prev, acquisitionCards: cards };
    });
  };

  const updatePerk = (cardIndex: number, perkIndex: number, text: string) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const cards = [...prev.acquisitionCards];
      const card = { ...cards[cardIndex] };
      const perks = [...card.perks];
      perks[perkIndex] = text;
      card.perks = perks;
      cards[cardIndex] = card;
      return { ...prev, acquisitionCards: cards };
    });
  };

  const deletePerk = (cardIndex: number, perkIndex: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const cards = [...prev.acquisitionCards];
      const card = { ...cards[cardIndex] };
      card.perks = card.perks.filter((_, idx) => idx !== perkIndex);
      cards[cardIndex] = card;
      return { ...prev, acquisitionCards: cards };
    });
  };

  // Specs helpers
  const updateSpec = (index: number, field: 'label' | 'value', text: string) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const specs = [...prev.specs];
      specs[index] = { ...specs[index], [field]: text };
      return { ...prev, specs };
    });
  };

  const addSpec = () => {
    setFormData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        specs: [...(prev.specs || []), { label: 'Feature', value: 'Value' }],
      };
    });
  };

  const deleteSpec = (index: number) => {
    setFormData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        specs: prev.specs.filter((_, idx) => idx !== index),
      };
    });
  };

  if (isLoading || !formData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-[#2C0E11] animate-spin" />
      </div>
    );
  }

  const activePrivilegesCount = formData.privileges.filter((p) => p.enabled !== false).length;
  const activeAcquisitionCount = formData.acquisitionCards.filter((c) => c.enabled !== false).length;

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-8 animate-in fade-in duration-500 pb-20">
      {/* ================= HEADER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200/60">
        <div>
          <h2 className="text-2xl font-bold text-[#2C0E11] tracking-tight flex items-center gap-2.5">
            <Crown className="w-7 h-7 text-[#C9A86A]" />
            Cardinal Arthur Club CMS
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Dynamic management for Club limited edition cards, privileges, acquisition tiers, and copy.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
            title="Refresh from database"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="hidden sm:inline-flex h-11 items-center gap-2 rounded-full bg-gray-100 px-5 text-sm font-semibold text-gray-700 hover:bg-gray-200 transition-colors cursor-pointer"
          >
            Reset defaults
          </button>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#2C0E11] px-6 text-sm font-bold text-white transition-all hover:bg-[#2C0E11]/90 shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {saveMutation.isPending ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Changes
          </button>
        </div>
      </div>

      {/* ================= KPI / STATS BAR ================= */}
      <StatGrid>
        <StatCard
          icon={Layers}
          label="Total Allocation"
          value={`${formData.totalCards} Cards`}
        />
        <StatCard
          icon={Crown}
          label="Remaining Cards"
          value={`${formData.remainingCards} Available`}
        />
        <StatCard
          icon={Sparkles}
          label="Active Privileges"
          value={`${activePrivilegesCount} / ${formData.privileges.length}`}
        />
        <StatCard
          icon={Sliders}
          label="Acquisition Tiers"
          value={`${activeAcquisitionCount} / ${formData.acquisitionCards.length}`}
        />
      </StatGrid>

      {/* ================= TAB NAVIGATION ================= */}
      <div className="flex border-b border-gray-200/80 gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab('cards')}
          className={cn(
            'flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-t-xl transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'cards'
              ? 'bg-white border-t-2 border-[#2C0E11] text-[#2C0E11] shadow-xs font-semibold'
              : 'text-gray-500 hover:text-gray-900 hover:bg-white/50'
          )}
        >
          <Crown className="w-4 h-4 text-[#C9A86A]" />
          Card Allocation & Counter ({formData.remainingCards}/{formData.totalCards})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('privileges')}
          className={cn(
            'flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-t-xl transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'privileges'
              ? 'bg-white border-t-2 border-[#2C0E11] text-[#2C0E11] shadow-xs font-semibold'
              : 'text-gray-500 hover:text-gray-900 hover:bg-white/50'
          )}
        >
          <Sparkles className="w-4 h-4 text-[#C9A86A]" />
          Privilege Cards ({activePrivilegesCount} active)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('acquisition')}
          className={cn(
            'flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-t-xl transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'acquisition'
              ? 'bg-white border-t-2 border-[#2C0E11] text-[#2C0E11] shadow-xs font-semibold'
              : 'text-gray-500 hover:text-gray-900 hover:bg-white/50'
          )}
        >
          <Layers className="w-4 h-4 text-[#C9A86A]" />
          Acquisition Cards ({activeAcquisitionCount} active)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={cn(
            'flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-t-xl transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'hero'
              ? 'bg-white border-t-2 border-[#2C0E11] text-[#2C0E11] shadow-xs font-semibold'
              : 'text-gray-500 hover:text-gray-900 hover:bg-white/50'
          )}
        >
          <FileText className="w-4 h-4 text-[#C9A86A]" />
          Hero & General Copy
        </button>
      </div>

      {/* ================= TAB 1: CARD ALLOCATION & COUNTER ================= */}
      {activeTab === 'cards' && (
        <div className="space-y-6">
          {/* Main Card Counter */}
          <div className="bg-gradient-to-br from-[#1E1113] to-[#2C0E11] rounded-2xl p-6 sm:p-8 text-white shadow-lg border border-[#C9A86A]/20">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs uppercase tracking-widest bg-[#C9A86A]/20 text-[#E5C9A4] border border-[#C9A86A]/30 mb-3">
                  <Crown className="w-3.5 h-3.5" />
                  Membership Cards Counter
                </span>
                <h3 className="text-2xl sm:text-3xl font-heading tracking-tight text-white">
                  Limited Cards Count
                </h3>
                <p className="text-white/70 text-sm mt-1 max-w-xl">
                  Change the number of cards here (e.g. 50, 46, etc.). It automatically updates across all sentences, numbers, teasers, and the club page without needing to edit multiple inputs.
                </p>
              </div>

              {/* Stepper Controls */}
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-black/40 backdrop-blur-md p-4 rounded-2xl border border-white/10 self-start lg:self-auto">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustCardCount(-1)}
                    disabled={formData.totalCards <= 1}
                    className="h-12 w-12 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 cursor-pointer"
                    title="Decrease card edition count by 1"
                  >
                    <Minus className="w-5 h-5" />
                  </button>

                  <div className="flex flex-col items-center px-4">
                    <input
                      type="number"
                      min={1}
                      value={formData.totalCards}
                      onChange={(e) => {
                        const val = Math.max(1, parseInt(e.target.value) || 1);
                        setFormData({
                          ...formData,
                          totalCards: val,
                          remainingCards: val,
                        });
                      }}
                      className="w-20 text-center text-3xl sm:text-4xl font-heading font-bold text-[#E5C9A4] bg-transparent border-b border-[#C9A86A]/40 focus:outline-none focus:border-[#E5C9A4]"
                    />
                    <span className="text-[10px] uppercase tracking-wider text-white/50 mt-1">
                      total cards
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => adjustCardCount(1)}
                    className="h-12 w-12 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                    title="Increase card edition count by 1"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                {/* Quick actions for sold cards */}
                <div className="pt-3 sm:pt-0 sm:pl-4 sm:border-l border-white/10 flex flex-col gap-1.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => adjustRemaining(-1)}
                    disabled={formData.remainingCards <= 0}
                    className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-500/30 text-xs font-semibold transition active:scale-95 disabled:opacity-30 cursor-pointer text-center"
                    title="One customer bought a card: decrease remaining available by 1"
                  >
                    Mark 1 Sold ({formData.remainingCards} left)
                  </button>
                  {formData.remainingCards < formData.totalCards && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          remainingCards: formData.totalCards,
                        })
                      }
                      className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 text-[11px] transition text-center"
                    >
                      Reset to full ({formData.totalCards})
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Live Auto-Applied Text Preview */}
            <div className="mt-6 pt-6 border-t border-white/10 space-y-3">
              <span className="text-[11px] uppercase tracking-widest text-[#E5C9A4] font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Live Preview: All numbers and sentences update automatically
              </span>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-black/30 border border-white/5 space-y-1">
                  <span className="text-white/40 uppercase tracking-wider text-[10px] block">
                    1. Hero Badge
                  </span>
                  <span className="text-[#E5C9A4] font-medium">
                    {formatClubTemplate(
                      formData.badgeText || 'Limited to {count} membership cards',
                      formData.remainingCards,
                      formData.totalCards
                    )}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-black/30 border border-white/5 space-y-1">
                  <span className="text-white/40 uppercase tracking-wider text-[10px] block">
                    2. Specs Bar Allocation
                  </span>
                  <span className="text-[#E5C9A4] font-medium">
                    {formatClubTemplate(
                      formData.specs[0]?.value || '{count} Cards Only',
                      formData.remainingCards,
                      formData.totalCards
                    )}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-black/30 border border-white/5 space-y-1 md:col-span-2">
                  <span className="text-white/40 uppercase tracking-wider text-[10px] block">
                    3. Intro Statement
                  </span>
                  <span className="text-white/80 leading-relaxed block">
                    {formatClubTemplate(
                      formData.intro,
                      formData.remainingCards,
                      formData.totalCards
                    )}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-black/30 border border-white/5 space-y-1 md:col-span-2">
                  <span className="text-white/40 uppercase tracking-wider text-[10px] block">
                    4. Scarcity Statement
                  </span>
                  <span className="text-white/80 leading-relaxed block">
                    {formatClubTemplate(
                      formData.scarcity,
                      formData.remainingCards,
                      formData.totalCards
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Optional Specs Bar Editor */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-gray-200/80 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h4 className="text-base font-bold text-gray-900">Specs Bar Labels</h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  The 4 columns shown below the 3D card on the Club page.
                </p>
              </div>
              <button
                type="button"
                onClick={addSpec}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2C0E11] bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-full transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Spec
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {formData.specs.map((spec, sIdx) => (
                <div
                  key={sIdx}
                  className="p-3.5 rounded-xl border border-gray-200/80 bg-gray-50/50 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Label
                    </label>
                    <input
                      type="text"
                      value={spec.label}
                      onChange={(e) => updateSpec(sIdx, 'label', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium focus:ring-1 focus:ring-[#2C0E11]/30"
                      placeholder="e.g. Total Allocation"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Value
                    </label>
                    <input
                      type="text"
                      value={spec.value}
                      onChange={(e) => updateSpec(sIdx, 'value', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-800 focus:ring-1 focus:ring-[#2C0E11]/30"
                      placeholder="e.g. {count} Cards Only"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-200/60 text-[11px] text-gray-400">
                    <span>Preview: {formatClubTemplate(spec.value, formData.remainingCards, formData.totalCards)}</span>
                    <button
                      type="button"
                      onClick={() => deleteSpec(sIdx)}
                      className="text-red-500 hover:text-red-700 transition p-1"
                      title="Delete spec"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: PRIVILEGE CARDS ================= */}
      {activeTab === 'privileges' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-gray-200/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h4 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#C9A86A]" />
                  Privileges Cards Editor
                </h4>
                <p className="text-xs text-gray-500 mt-1">
                  Edit numbers, titles, descriptions, and toggle visibility on the storefront for each card.
                </p>
              </div>

              <button
                type="button"
                onClick={addPrivilege}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2C0E11] text-white text-xs font-bold hover:bg-[#2C0E11]/90 transition shadow-xs cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Add Privilege Card
              </button>
            </div>

            {/* Section Heading Customization */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 pb-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Section Subtitle / Badge
                </label>
                <input
                  type="text"
                  value={formData.privilegesBadge}
                  onChange={(e) => setFormData({ ...formData, privilegesBadge: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-medium"
                  placeholder="Membership Privileges"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Section Main Title
                </label>
                <input
                  type="text"
                  value={formData.privilegesTitle}
                  onChange={(e) => setFormData({ ...formData, privilegesTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold"
                  placeholder="What Membership Unlocks"
                />
              </div>
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              {formData.privileges.map((privilege, pIdx) => {
                const isEnabled = privilege.enabled !== false;

                return (
                  <div
                    key={privilege.id || pIdx}
                    className={cn(
                      'rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between',
                      isEnabled
                        ? 'border-gray-200 bg-white shadow-xs'
                        : 'border-dashed border-gray-300 bg-gray-50/70 opacity-60'
                    )}
                  >
                    <div>
                      {/* Top Bar of the Card */}
                      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={privilege.number}
                            onChange={(e) => updatePrivilegeField(pIdx, 'number', e.target.value)}
                            className="w-14 px-2 py-1 text-xs font-bold text-center tracking-widest uppercase bg-amber-50 text-amber-900 border border-amber-200 rounded-lg"
                            placeholder="01"
                            title="Card Number"
                          />

                          <button
                            type="button"
                            onClick={() => togglePrivilegeEnabled(pIdx)}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer',
                              isEnabled
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-gray-200 text-gray-600 border border-gray-300'
                            )}
                            title={isEnabled ? 'Visible on storefront' : 'Hidden from storefront'}
                          >
                            {isEnabled ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                Visible
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                Hidden
                              </>
                            )}
                          </button>
                        </div>

                        {/* Reorder and Delete controls */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => movePrivilege(pIdx, 'up')}
                            disabled={pIdx === 0}
                            className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-20 cursor-pointer"
                            title="Move up"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePrivilege(pIdx, 'down')}
                            disabled={pIdx === formData.privileges.length - 1}
                            className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-20 cursor-pointer"
                            title="Move down"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePrivilege(pIdx)}
                            className="p-1 text-red-400 hover:text-red-600 transition cursor-pointer ml-1"
                            title="Delete privilege card"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Card Title */}
                      <div className="mb-3">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                          Card Title
                        </label>
                        <input
                          type="text"
                          value={privilege.title}
                          onChange={(e) => updatePrivilegeField(pIdx, 'title', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm font-bold uppercase text-gray-900 tracking-tight"
                          placeholder="e.g. EXCLUSIVE MEMBERSHIP"
                        />
                      </div>

                      {/* Card Description */}
                      <div className="mb-3">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={privilege.description || ''}
                          onChange={(e) => updatePrivilegeField(pIdx, 'description', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-700 leading-relaxed resize-none"
                          placeholder="Short description of this privilege..."
                        />
                      </div>

                      {/* Sub-details (e.g. Card 02 breakdown) */}
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                            Nested Details ({privilege.details?.length || 0})
                          </span>
                          <button
                            type="button"
                            onClick={() => addPrivilegeDetail(pIdx)}
                            className="text-[10px] font-bold text-[#2C0E11] hover:underline cursor-pointer"
                          >
                            + Add Sub-detail
                          </button>
                        </div>

                        {privilege.details && privilege.details.length > 0 && (
                          <div className="space-y-2 mt-2">
                            {privilege.details.map((detail, dIdx) => (
                              <div
                                key={dIdx}
                                className="p-2.5 rounded-lg bg-gray-50 border border-gray-200/70 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <input
                                    type="text"
                                    value={detail.label}
                                    onChange={(e) =>
                                      updatePrivilegeDetail(pIdx, dIdx, 'label', e.target.value)
                                    }
                                    className="w-full px-2 py-1 bg-white border border-gray-200 rounded text-xs font-semibold text-gray-800"
                                    placeholder="Detail label (e.g. Advance membership)"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => deletePrivilegeDetail(pIdx, dIdx)}
                                    className="text-red-400 hover:text-red-600 p-1"
                                    title="Remove detail"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={detail.text}
                                  onChange={(e) =>
                                    updatePrivilegeDetail(pIdx, dIdx, 'text', e.target.value)
                                  }
                                  className="w-full px-2 py-1 bg-white border border-gray-200 rounded text-xs text-gray-600"
                                  placeholder="Detail text..."
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: ACQUISITION CARDS ================= */}
      {activeTab === 'acquisition' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-gray-200/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h4 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#C9A86A]" />
                  Acquisition Cards Editor
                </h4>
                <p className="text-xs text-gray-500 mt-1">
                  Customize card tier names, pricing, price notes, bullet features, and button actions.
                </p>
              </div>

              <button
                type="button"
                onClick={addAcquisitionCard}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2C0E11] text-white text-xs font-bold hover:bg-[#2C0E11]/90 transition shadow-xs cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Add Acquisition Tier
              </button>
            </div>

            {/* Section Header Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 pb-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Section Subtitle / Badge
                </label>
                <input
                  type="text"
                  value={formData.acquisitionBadge}
                  onChange={(e) => setFormData({ ...formData, acquisitionBadge: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-medium"
                  placeholder="Acquisition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Section Main Title
                </label>
                <input
                  type="text"
                  value={formData.acquisitionTitle}
                  onChange={(e) => setFormData({ ...formData, acquisitionTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold"
                  placeholder="How To Secure Your Card"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Section Description
                </label>
                <input
                  type="text"
                  value={formData.acquisitionDescription}
                  onChange={(e) =>
                    setFormData({ ...formData, acquisitionDescription: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-700"
                  placeholder="Receive your card free..."
                />
              </div>
            </div>

            {/* Acquisition Cards List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {formData.acquisitionCards.map((card, cIdx) => {
                const isEnabled = card.enabled !== false;

                return (
                  <div
                    key={card.id || cIdx}
                    className={cn(
                      'rounded-2xl p-6 border transition-all duration-200 flex flex-col justify-between space-y-5',
                      isEnabled
                        ? 'border-gray-200 bg-white shadow-xs'
                        : 'border-dashed border-gray-300 bg-gray-50/70 opacity-60'
                    )}
                  >
                    <div className="space-y-4">
                      {/* Top Header of Card */}
                      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={card.badge}
                            onChange={(e) => updateAcquisitionField(cIdx, 'badge', e.target.value)}
                            className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-[#C9A86A]/20 text-[#2C0E11] border border-[#C9A86A]/40 rounded-full"
                            placeholder="Badge (e.g. Earned)"
                          />

                          <input
                            type="text"
                            value={card.tierLabel}
                            onChange={(e) =>
                              updateAcquisitionField(cIdx, 'tierLabel', e.target.value)
                            }
                            className="w-24 px-2 py-1 text-xs font-mono text-gray-500 bg-gray-100 border border-gray-200 rounded-lg text-center"
                            placeholder="Tier 01-B"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleAcquisitionEnabled(cIdx)}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer',
                              isEnabled
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-gray-200 text-gray-600 border border-gray-300'
                            )}
                          >
                            {isEnabled ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                Visible
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                Hidden
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteAcquisitionCard(cIdx)}
                            className="p-1 text-red-400 hover:text-red-600 transition cursor-pointer"
                            title="Delete acquisition card"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Title */}
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                          Card Title
                        </label>
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) => updateAcquisitionField(cIdx, 'title', e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm font-bold text-gray-900"
                          placeholder="e.g. With Your Third Order"
                        />
                      </div>

                      {/* Pricing Row */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                            Price Display
                          </label>
                          <input
                            type="text"
                            value={card.price}
                            onChange={(e) => updateAcquisitionField(cIdx, 'price', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm font-extrabold text-gray-900"
                            placeholder="e.g. Complimentary or 1,000 EGP"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                            Price Note / Subtitle
                          </label>
                          <input
                            type="text"
                            value={card.priceNote}
                            onChange={(e) =>
                              updateAcquisitionField(cIdx, 'priceNote', e.target.value)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-600"
                            placeholder="e.g. One-time request"
                          />
                        </div>
                      </div>

                      {/* Features / Perks */}
                      <div className="pt-2">
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                            Features & Perks ({card.perks?.length || 0})
                          </label>
                          <button
                            type="button"
                            onClick={() => addPerk(cIdx)}
                            className="text-xs font-bold text-[#2C0E11] hover:underline cursor-pointer"
                          >
                            + Add Perk
                          </button>
                        </div>

                        <div className="space-y-2">
                          {(card.perks || []).map((perk, perkIdx) => (
                            <div key={perkIdx} className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                              <input
                                type="text"
                                value={perk}
                                onChange={(e) => updatePerk(cIdx, perkIdx, e.target.value)}
                                className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-800"
                                placeholder="Perk feature description..."
                              />
                              <button
                                type="button"
                                onClick={() => deletePerk(cIdx, perkIdx)}
                                className="p-1 text-gray-400 hover:text-red-500 transition"
                                title="Remove perk"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Button Action Settings */}
                      <div className="pt-3 border-t border-gray-100 grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                            Button Text
                          </label>
                          <input
                            type="text"
                            value={card.buttonText}
                            onChange={(e) =>
                              updateAcquisitionField(cIdx, 'buttonText', e.target.value)
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-800"
                            placeholder="e.g. Request Advance Card"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                            Action
                          </label>
                          <select
                            value={card.actionType}
                            onChange={(e) =>
                              updateAcquisitionField(
                                cIdx,
                                'actionType',
                                e.target.value as 'modal' | 'link'
                              )
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-xs bg-white text-gray-800"
                          >
                            <option value="modal">Open Request Modal</option>
                            <option value="link">Navigate to Page Link</option>
                          </select>
                        </div>

                        {card.actionType === 'link' && (
                          <div className="col-span-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                              Link Target URL
                            </label>
                            <input
                              type="text"
                              value={card.actionLink || '/marketplace'}
                              onChange={(e) =>
                                updateAcquisitionField(cIdx, 'actionLink', e.target.value)
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-800 font-mono"
                              placeholder="/marketplace"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: HERO & COPY ================= */}
      {activeTab === 'hero' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-gray-200/80 space-y-6">
          <h4 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            Hero & General Copy Texts
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-2">
                Club Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-900"
                placeholder="Cardinal Arthur Club"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-2">
                Tagline
              </label>
              <input
                type="text"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm italic text-gray-800"
                placeholder="A Privilege Beyond Fragrance."
              />
            </div>

            <div className="col-span-1 md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-2">
                Intro Statement
              </label>
              <textarea
                rows={3}
                value={formData.intro}
                onChange={(e) => setFormData({ ...formData, intro: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-800 leading-relaxed"
                placeholder="Limited to 50 membership cards only..."
              />
              <p className="text-xs text-gray-400 mt-1">
                Tip: Placeholders like <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-700">{'{count}'}</code>, <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-700">{'{remaining}'}</code>, or <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-700">{'{total}'}</code> are automatically updated.
              </p>
            </div>

            <div className="col-span-1 md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-2">
                Scarcity / Closing Text
              </label>
              <textarea
                rows={2}
                value={formData.scarcity}
                onChange={(e) => setFormData({ ...formData, scarcity: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-800 leading-relaxed"
                placeholder="Once all 50 cards are issued, no additional cards will be made available."
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-2">
                CTA Button Text (Home section)
              </label>
              <input
                type="text"
                value={formData.ctaButtonText}
                onChange={(e) => setFormData({ ...formData, ctaButtonText: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-800"
                placeholder="Explore The Club"
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Reset Defaults */}
      <ConfirmationModal
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleResetDefaults}
        title="Reset to Default Club Settings?"
        description="This will restore all default copy, 50 cards limit, 6 privileges, and acquisition tiers. You will still need to click 'Save Changes' to apply."
        confirmText="Reset Form"
        variant="warning"
      />
    </form>
  );
}
