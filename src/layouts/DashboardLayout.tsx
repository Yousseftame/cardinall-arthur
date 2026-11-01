import React, { useState } from 'react';
import { Outlet, NavLink as RouterNavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useAdminBadgeCount } from '../hooks/useAdminBadgeCount';
import { ADMIN_BADGE_COLLECTIONS, ADMIN_BADGE_STORES } from '../lib/adminBadges';
import { 
  LogOut, LayoutDashboard, ShoppingBag, Tags, Image as ImageIcon, 
  CreditCard, MessageSquare, HelpCircle, Phone, 
  Home, Clock, Eye, Users, Heart, FileText,
  Search, ShieldCheck, ChevronsLeft, Menu, PanelLeft, Globe, UserCheck, Mail,
  LayoutGrid, Flower2, Crown, Sparkles,
} from 'lucide-react';

const SIDEBAR_EASE = "duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)]";

// Simple class merger
function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

type NavEntry = 
  | { type: 'heading'; label: string }
  | { type: 'divider' }
  | { type: 'link'; href: string; icon: React.ElementType; label: string; disabled?: boolean };

const navEntries: NavEntry[] = [
  { type: 'link', href: '/admin', icon: LayoutDashboard, label: 'Dashboard Overview' },
  { type: 'divider' },
  { type: 'heading', label: 'Store Management' },
  { type: 'link', href: '/admin/categories', icon: Tags, label: 'Categories' },
  { type: 'link', href: '/admin/notes', icon: Flower2, label: 'Scent Notes' },
  { type: 'link', href: '/admin/products', icon: ShoppingBag, label: 'Products' },
  { type: 'link', href: '/admin/orders', icon: CreditCard, label: 'Orders' },
  { type: 'link', href: '/admin/club-requests', icon: Crown, label: 'Club Requests' },
  { type: 'link', href: '/admin/club-content', icon: Sparkles, label: 'Club Content CMS' },
  { type: 'link', href: '/admin/checkout', icon: ShieldCheck, label: 'Checkout Settings' },
  { type: 'divider' },
  { type: 'heading', label: 'Customer Service' },
  { type: 'link', href: '/admin/feedback', icon: MessageSquare, label: 'Feedback' },
  { type: 'link', href: '/admin/cant-find', icon: Search, label: 'Can\'t Find It' },
  { type: 'link', href: '/admin/contact', icon: Phone, label: 'Contact Us' },
  { type: 'divider' },
  { type: 'heading', label: 'Media Buyer' },
  { type: 'link', href: '/admin/customers', icon: UserCheck, label: 'Paid Customers' },
  { type: 'link', href: '/admin/newsletter', icon: Mail, label: 'Newsletter' },
  { type: 'divider' },
  { type: 'heading', label: 'Home Page' },
  { type: 'link', href: '/admin/hero', icon: Home, label: 'Hero Section', disabled: true },
  { type: 'link', href: '/admin/projects', icon: LayoutGrid, label: 'Latest Projects' },
  { type: 'link', href: '/admin/partners', icon: Users, label: 'Trusted Partners', disabled: true },
  { type: 'link', href: '/admin/banners', icon: ImageIcon, label: 'Banners' },
  { type: 'divider' },
  { type: 'heading', label: 'About Page' },
  { type: 'link', href: '/admin/about-intro', icon: FileText, label: 'About Us Intro' },
  { type: 'link', href: '/admin/timeline', icon: Clock, label: 'Timeline' },
  { type: 'link', href: '/admin/vision', icon: Eye, label: 'Vision' },
  { type: 'link', href: '/admin/socials', icon: Heart, label: 'On Socials', disabled: true },
  { type: 'divider' },
  { type: 'heading', label: 'Site Content' },
  { type: 'link', href: '/admin/faq', icon: HelpCircle, label: 'FAQ' },
  { type: 'link', href: '/admin/terms', icon: FileText, label: 'Terms & Conditions' },
];

export default function DashboardLayout() {
  const { logout, user } = useAuth();
  const initial = (user?.email?.[0] ?? "A").toUpperCase();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Badges: live Firestore listeners — +1 as soon as a new message lands
  const newFeedbackCount = useAdminBadgeCount(
    ADMIN_BADGE_STORES.feedbacks,
    ADMIN_BADGE_COLLECTIONS.feedbacks
  );
  const newContactCount = useAdminBadgeCount(
    ADMIN_BADGE_STORES.contact,
    ADMIN_BADGE_COLLECTIONS.contact
  );
  const newCantFindCount = useAdminBadgeCount(
    ADMIN_BADGE_STORES.cantFind,
    ADMIN_BADGE_COLLECTIONS.cantFind
  );
  const newClubAdvanceCount = useAdminBadgeCount(
    ADMIN_BADGE_STORES.clubAdvance,
    ADMIN_BADGE_COLLECTIONS.clubAdvance
  );

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  const onToggle = () => setCollapsed(!collapsed);
  const onMobileClose = () => setMobileOpen(false);

  return (
    <div className="flex h-dvh max-h-dvh bg-[#F4F4F4] text-gray-800 font-sans overflow-hidden">
      
      {/* Mobile Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-[#2C0E11]/30 transition-opacity duration-300 lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={onMobileClose}
        aria-hidden
      />

      {/* Sidebar — logo + footer fixed; only nav scrolls */}
      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex h-dvh max-h-dvh shrink-0 flex-col overflow-hidden bg-[#F4F4F4] pt-6 transition-[width,transform,padding] lg:sticky lg:top-0",
          SIDEBAR_EASE,
          collapsed ? "lg:w-[76px] lg:px-3" : "lg:w-[320px] lg:px-5",
          "w-[min(320px,85vw)] px-5",
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo Container */}
        <div
          className={cn(
            "mb-6 flex items-center shrink-0",
            collapsed ? "lg:h-11 lg:justify-center" : "h-12 px-3 justify-center"
          )}
        >
          <div
            onClick={() => { navigate('/admin'); onMobileClose(); }}
            className={cn(
              "relative flex shrink-0 items-center justify-center overflow-hidden transition-[width,height] cursor-pointer",
              SIDEBAR_EASE,
              collapsed ? "lg:h-11 lg:w-11" : "h-11 w-full"
            )}
          >
            {/* Cardinal Text */}
            <span
              className={cn(
                "grid min-w-0 transition-[grid-template-columns,opacity,margin]",
                SIDEBAR_EASE,
                collapsed ? "lg:grid-cols-[0fr] lg:opacity-0 lg:mr-0" : "grid-cols-[1fr] opacity-100 mr-2 md:mr-3"
              )}
            >
              <span className="overflow-hidden whitespace-nowrap font-heading text-base font-bold tracking-tighter uppercase text-[#2C0E11] mt-0.5">
                Cardinal
              </span>
            </span>

            {/* Logo Image */}
            <img 
              src="/logo-removebg-preview.png" 
              alt="Logo" 
              className="h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105 shrink-0" 
            />

            {/* Arthur Text */}
            <span
              className={cn(
                "grid min-w-0 transition-[grid-template-columns,opacity,margin]",
                SIDEBAR_EASE,
                collapsed ? "lg:grid-cols-[0fr] lg:opacity-0 lg:ml-0" : "grid-cols-[1fr] opacity-100 ml-2 md:ml-3"
              )}
            >
              <span className="overflow-hidden whitespace-nowrap font-heading text-base font-bold tracking-tighter uppercase text-[#2C0E11] mt-0.5">
                Arthur
              </span>
            </span>
          </div>
        </div>

        {/* Navigation List — independent scroll so bottom links stay reachable */}
        <nav
          className="sidebar-nav flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-y-contain pb-3"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {navEntries.map((entry, index) => {
            if (entry.type === "divider") {
              return (
                <div
                  key={`divider-${index}`}
                  className="mx-3 my-3 h-px bg-[#2C0E11]/10 shrink-0"
                />
              );
            }

            if (entry.type === "heading") {
              return (
                <div
                  key={`heading-${index}`}
                  className={cn(
                    "grid min-w-0 transition-[grid-template-columns,opacity]",
                    SIDEBAR_EASE,
                    collapsed ? "lg:grid-cols-[0fr] lg:opacity-0" : "grid-cols-[1fr] opacity-100"
                  )}
                >
                  <div className="overflow-hidden whitespace-nowrap px-3 pb-1 pt-1">
                    <span className="text-[12px] font-semibold text-[#8c8c8c] tracking-[0.14em] uppercase">
                      {entry.label}
                    </span>
                  </div>
                </div>
              );
            }

            let badgeCount: number | undefined;
            let badgeTone: 'default' | 'danger' = 'default';
            if (entry.href === '/admin/feedback') {
              badgeCount = newFeedbackCount;
            } else if (entry.href === '/admin/contact') {
              badgeCount = newContactCount;
            } else if (entry.href === '/admin/cant-find') {
              badgeCount = newCantFindCount;
            } else if (entry.href === '/admin/club-requests') {
              badgeCount = newClubAdvanceCount;
              badgeTone = 'danger';
            }

            return (
              <NavLink
                key={entry.href}
                item={entry}
                collapsed={collapsed}
                active={location.pathname === entry.href}
                badgeCount={badgeCount}
                badgeTone={badgeTone}
                onClick={onMobileClose}
              />
            );
          })}
        </nav>

        {/* Bottom Actions — pinned above browser chrome / home indicator */}
        <div
          className="mt-2 flex flex-col gap-1 shrink-0 border-t border-[#2C0E11]/10 pt-3 px-0"
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={onToggle}
            className={cn(navItemClass({ collapsed }), "hidden lg:flex")}
          >
            <ChevronsLeft
              className={cn(
                "h-[20px] w-[20px] shrink-0 transition-transform",
                SIDEBAR_EASE,
                collapsed && "lg:rotate-180"
              )}
              strokeWidth={1.8}
            />
            <SidebarLabel collapsed={collapsed}>
              {collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            </SidebarLabel>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className={cn(navItemClass({ collapsed, danger: true }))}
          >
            <LogOut className="h-[20px] w-[20px] shrink-0" strokeWidth={1.8} />
            <SidebarLabel collapsed={collapsed}>Sign Out</SidebarLabel>
          </button>
        </div>
      </aside>
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        
        {/* Top Navbar */}
        <header className="flex items-center gap-3 px-4 py-5 md:gap-4 md:px-8 z-10 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-gray-800 lg:hidden shadow-[0_2px_12px_rgba(0,0,0,0.04)]"
          >
            <Menu className="h-5 w-5" />
          </button>
          
          <button
            type="button"
            onClick={onToggle}
            className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-gray-800 lg:flex shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:bg-gray-50 transition-colors"
          >
            <PanelLeft className="h-5 w-5" />
          </button>

          <div className="hidden sm:flex items-center gap-3">
            <h1 className="truncate text-lg font-bold tracking-tight text-gray-900">
              {(navEntries.find(e => 'href' in e && e.href === location.pathname) as Extract<NavEntry, { type: 'link' }>)?.label || "Dashboard"}
            </h1>
            <span className="inline-flex items-center rounded-full bg-[#2C0E11]/10 px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-bold text-[#2C0E11]">
              Admin Panel
            </span>
          </div>

          <label className="relative ml-auto hidden min-w-0 flex-1 max-w-xl md:block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              placeholder="Search..."
              className="h-12 w-full rounded-full bg-white pr-4 pl-11 text-sm font-medium text-gray-900 outline-none placeholder:text-gray-400 shadow-[0_2px_12px_rgba(0,0,0,0.04)] focus:ring-2 focus:ring-[#2C0E11]/20 transition-all border-none"
            />
          </label>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <a
              href="/"
              target="_blank"
              className="hidden h-12 items-center rounded-full bg-[#2C0E11] px-6 text-sm font-bold text-white transition-colors duration-200 hover:bg-[#2C0E11]/90 sm:inline-flex shadow-sm"
            >
              View Store
            </a>
            <a
              href="/"
              target="_blank"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#2C0E11] text-white sm:hidden shadow-sm"
            >
              <Globe className="h-4 w-4" />
            </a>

            {/* Avatar Dropdown Placeholder */}
            <div className="h-12 w-12 rounded-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.04)] flex items-center justify-center p-1 cursor-pointer hover:bg-gray-50 transition-colors">
               <div className="w-full h-full rounded-full bg-gradient-to-br from-[#2C0E11] to-red-900 text-white flex items-center justify-center font-bold text-sm">
                 {initial}
               </div>
            </div>
          </div>
        </header>

        {/* Page Content (Scrollable) */}
        <main className="flex-1 overflow-y-auto p-8 relative scrollbar-hide">
          <div className="w-full relative z-10 h-full">
            <Outlet />
          </div>
        </main>
      </div>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .sidebar-nav {
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: contain;
          touch-action: pan-y;
        }
        .sidebar-nav::-webkit-scrollbar {
          width: 4px;
        }
        .sidebar-nav::-webkit-scrollbar-thumb {
          background: rgba(44, 14, 17, 0.18);
          border-radius: 999px;
        }
      `}</style>
    </div>
  );
}

function NavLink({
  item,
  collapsed,
  active,
  badgeCount,
  badgeTone = 'default',
  onClick,
}: {
  item: Extract<NavEntry, { type: 'link' }>;
  collapsed: boolean;
  active: boolean;
  badgeCount?: number;
  badgeTone?: 'default' | 'danger';
  onClick: () => void;
}) {
  const Icon = item.icon;
  const disabled = Boolean(item.disabled);
  const badgeBg = badgeTone === 'danger' ? 'bg-red-500' : 'bg-[#2C0E11]';

  const content = (
    <>
      <span className="relative shrink-0 flex items-center justify-center">
        <Icon className="h-[20px] w-[20px]" strokeWidth={active && !disabled ? 2.5 : 1.8} />
        {badgeCount !== undefined && badgeCount > 0 && !disabled && (
          <span 
            className={cn(
              "absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-xs transition-transform duration-200",
              badgeBg,
              collapsed ? "scale-100" : "scale-0 lg:hidden"
            )}
          >
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
        {disabled && collapsed && (
          <span
            className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[#2C0E11] ring-2 ring-[#F4F4F4]"
            title="Hold"
          />
        )}
      </span>
      <SidebarLabel collapsed={collapsed} className="flex-1 min-w-0">
        <div className="flex items-center justify-between w-full gap-2">
          <span className="truncate">{item.label}</span>
          {disabled ? (
            <span className="ml-auto shrink-0 inline-flex items-center justify-center px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide rounded-full bg-[#2C0E11] text-white">
              Hold
            </span>
          ) : badgeCount !== undefined && badgeCount > 0 ? (
            <span
              className={cn(
                'ml-2 shrink-0 inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-bold rounded-full text-white shadow-xs',
                badgeBg
              )}
            >
              {badgeCount}
            </span>
          ) : null}
        </div>
      </SidebarLabel>
    </>
  );

  if (disabled) {
    return (
      <div
        title={`${item.label} — on hold`}
        aria-disabled="true"
        className={cn(navItemClass({ collapsed, disabled: true }), "cursor-not-allowed select-none")}
      >
        {content}
      </div>
    );
  }

  return (
    <RouterNavLink
      to={item.href}
      title={item.label}
      onClick={onClick}
      className={navItemClass({ collapsed, active })}
    >
      {content}
    </RouterNavLink>
  );
}

function navItemClass({
  collapsed,
  active = false,
  danger = false,
  disabled = false,
}: {
  collapsed: boolean;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  return cn(
    "flex items-center text-[15px] font-medium transition-[width,height,background-color,color,box-shadow,gap,border-radius]",
    SIDEBAR_EASE,
    collapsed
      ? "gap-3 px-3 py-3 lg:mx-auto lg:h-11 lg:w-11 lg:justify-center lg:gap-0 lg:rounded-2xl lg:px-0 lg:py-0"
      : "w-full gap-3 rounded-2xl px-3 py-3",
    disabled
      ? "text-[#9CA3AF] opacity-70 pointer-events-none"
      : danger
        ? "text-red-500 hover:bg-red-50 hover:text-red-600"
        : active
          ? "bg-white font-semibold text-[#2C0E11] shadow-[0_8px_24px_rgba(44,14,17,0.08)]"
          : "text-[#6B7280] hover:bg-white/70 hover:text-[#2C0E11]"
  );
}

function SidebarLabel({
  collapsed,
  className,
  children,
}: {
  collapsed: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "grid min-w-0 transition-[grid-template-columns,opacity]",
        SIDEBAR_EASE,
        collapsed ? "lg:grid-cols-[0fr] lg:opacity-0" : "grid-cols-[1fr] opacity-100",
        className
      )}
    >
      <span className="overflow-hidden whitespace-nowrap">{children}</span>
    </span>
  );
}
