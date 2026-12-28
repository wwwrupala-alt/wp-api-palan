import React, { useState } from 'react';
import {
  LayoutDashboard,
  MessageSquare,
  Smartphone,
  Users,
  FileText,
  Send,
  Bot,
  BarChart3,
  ShieldCheck,
  Crown,
  LogOut,
  Sun,
  Moon,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  X,
  AlertCircle,
  Workflow,
  Phone,
  Wallet,
  Target,
  Webhook,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useWhatsAppAccounts } from '../context/WhatsAppAccountsContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useWhiteLabel } from '../context/WhiteLabelContext.tsx';
import { WhatsAppPinModal } from './WhatsAppPinModal.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  isMobileOpen,
  setIsMobileOpen,
}) => {
  const { userProfile, signOut, organization, isMasterAdmin, isAdmin, isUser, impersonatedBy } = useAuth();
  const { activeAccount } = useWhatsAppAccounts();
  const { theme, toggleTheme } = useTheme();
  const { branding } = useWhiteLabel();

  // Change Password state for logged in user (User, Admin, Master)
  const [isChangePassOpen, setIsChangePassOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);

  const handleOpenChangePass = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPassError(null);
    setPassSuccess(null);
    setIsChangePassOpen(true);
  };

  const handleChangePassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);

    const identifier = userProfile?.phone || userProfile?.email || userProfile?.uid;
    if (!identifier) {
      setPassError('Could not identify user account.');
      return;
    }
    if (!oldPassword.trim()) {
      setPassError('Please enter your current old password.');
      return;
    }
    if (newPassword.length < 6) {
      setPassError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('New password and confirm password do not match.');
      return;
    }

    setPassLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          oldPassword: oldPassword.trim(),
          newPassword: newPassword.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to change password.');
      }

      setPassSuccess('Password successfully updated!');
      setTimeout(() => {
        setIsChangePassOpen(false);
      }, 1500);
    } catch (err: any) {
      setPassError(err.message || 'Failed to change password.');
    } finally {
      setPassLoading(false);
    }
  };

  type NavItem = { id: string; label: string; icon: React.ComponentType<{ className?: string }>; title?: string };
  type NavSection = { title: string; items: NavItem[] };

  const workspaceItems: NavItem[] = [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }];

  const canAccessInbox =
    isMasterAdmin ||
    (userProfile?.canAccessInbox !== false &&
      (userProfile?.subscription?.features as any)?.canInbox !== false);
  if (canAccessInbox) {
    workspaceItems.push({ id: 'inbox', label: 'Inbox', icon: MessageSquare });
  }

  workspaceItems.push(
    { id: 'contacts', label: 'Contacts', icon: Users },
    { id: 'templates', label: 'Templates', icon: FileText }
  );

  const growthItems: NavItem[] = [{ id: 'campaigns', label: 'Campaigns', icon: Send }];

  const canAccessDrip =
    isMasterAdmin ||
    (userProfile?.canAccessDripCampaigns !== false &&
      (userProfile?.subscription?.features as any)?.canDripCampaigns !== false);
  if (canAccessDrip) {
    growthItems.push({ id: 'drip', label: 'Drip Campaigns', icon: Workflow });
  }

  growthItems.push({ id: 'analytics', label: 'Analytics', icon: BarChart3 });

  const canAccessCrmLeads =
    isMasterAdmin ||
    (userProfile?.canAccessCrmLeads !== false &&
      (userProfile?.subscription?.features as any)?.canAccessCrmLeads !== false &&
      (userProfile?.subscription?.features as any)?.canCrmLeads !== false);
  if (canAccessCrmLeads) {
    growthItems.push({ id: 'crm-leads', label: 'CRM Leads', icon: Target });
  }

  const canAccessAutomations =
    isMasterAdmin ||
    (userProfile?.canAccessAutomations !== false &&
      (userProfile?.subscription?.features as any)?.canAutomations !== false);
  if (canAccessAutomations) {
    growthItems.push({ id: 'automations', label: 'Automations', icon: Bot });
  }

  const systemItems: NavItem[] = [];

  const canAccessVoiceAiApi =
    isMasterAdmin ||
    userProfile?.canAccessVoiceAiApi === true ||
    (userProfile?.subscription?.features as any)?.canAccessVoiceAiApi === true;
  if (canAccessVoiceAiApi) {
    systemItems.push({ id: 'voice-ai-api', label: 'Voice AI & API', icon: Webhook });
  }

  if (isAdmin || isMasterAdmin) {
    systemItems.push({ id: 'users', label: 'Users & Team', icon: Users });

    const canAccessSettings = isMasterAdmin || userProfile?.canAccessSettingsMetaApi !== false;
    if (canAccessSettings) {
      systemItems.push({ id: 'admin', label: 'Meta Settings', icon: ShieldCheck });
    }
  }

  const canAccessWallet = isMasterAdmin || userProfile?.canAccessWallet !== false;
  if (canAccessWallet) {
    systemItems.push({ id: 'wallet', label: 'Wallet', icon: Wallet });
  }

  // LAST ITEM IN MENU: WhatsApp Numbers (PIN protected)
  systemItems.push({
    id: 'whatsapp',
    label: 'WhatsApp Numbers',
    icon: Smartphone,
    title: 'PIN protected',
  });

  const navSections: NavSection[] = [];
  if (isMasterAdmin && !impersonatedBy) {
    navSections.push({
      title: 'Platform',
      items: [{ id: 'master', label: 'Master Control', icon: Crown }],
    });
  }
  if (workspaceItems.length > 0) {
    navSections.push({ title: 'Workspace', items: workspaceItems });
  }
  if (growthItems.length > 0) {
    navSections.push({ title: 'Growth', items: growthItems });
  }
  if (systemItems.length > 0) {
    navSections.push({ title: 'System', items: systemItems });
  }

  const workspaceBrandName =
    (branding.isCustomDomain ? branding.brandName : null) ||
    (userProfile?.role === 'user' &&
    (userProfile?.adminBrandName || (organization as any)?.adminBrandName)
      ? userProfile.adminBrandName || (organization as any).adminBrandName
      : organization?.name || branding.brandName || 'Workspace');

  const workspaceSubtitle = branding.isCustomDomain
    ? `${branding.brandName} Portal`
    : userProfile?.role === 'user'
    ? 'Customer Portal'
    : isMasterAdmin
    ? 'Platform Admin'
    : 'Business Portal';

  const brandLogoUrl =
    branding.logoUrl || organization?.logoUrl || userProfile?.adminLogoUrl || userProfile?.logoUrl;

  const helplinePhone = organization?.contactPhone || userProfile?.adminContactPhone;
  const userRoleLabel =
    isMasterAdmin && !impersonatedBy
      ? 'Master Admin'
      : isAdmin || userProfile?.role === 'owner'
      ? 'Admin'
      : 'User';

  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  const handleNavClick = (tabId: string) => {
    if (tabId === 'whatsapp') {
      const isMasterUnlocked = sessionStorage.getItem('wa_numbers_master_unlocked') === 'true';
      const isUnlocked = sessionStorage.getItem('wa_numbers_unlocked') === 'true';
      if (!isMasterUnlocked && !isUnlocked) {
        setIsPinModalOpen(true);
        return;
      }
    } else {
      // If leaving WhatsApp Numbers menu, re-lock unless unlocked with master 1646 PIN
      if (sessionStorage.getItem('wa_numbers_master_unlocked') !== 'true') {
        sessionStorage.removeItem('wa_numbers_unlocked');
      }
    }
    setCurrentTab(tabId);
    setIsMobileOpen(false);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden backdrop-blur-xs"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white dark:bg-neutral-900 border-r border-neutral-200/80 dark:border-neutral-800 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Clean Brand Header */}
        <div className="h-14 px-4 border-b border-neutral-200/70 dark:border-neutral-800/80 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {brandLogoUrl ? (
              <img
                src={brandLogoUrl}
                alt={workspaceBrandName}
                className="h-7 max-w-[100px] w-auto object-contain rounded shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white shrink-0">
                <MessageSquare className="w-4 h-4 fill-white/20" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p
                className="font-semibold text-[13px] leading-tight tracking-tight text-neutral-900 dark:text-white truncate"
                title={workspaceBrandName}
              >
                {workspaceBrandName}
              </p>
              <p className="text-[10.5px] leading-tight text-neutral-500 dark:text-neutral-400 truncate">
                {workspaceSubtitle}
              </p>
            </div>
          </div>
          {isMobileOpen && (
            <button
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-md shrink-0 cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Compact 1-Line Connection Strip */}
        {activeAccount && activeAccount.connectionStatus === 'connected' ? (
          <div className="px-4 py-2 border-b border-neutral-100 dark:border-neutral-800/70 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium shrink-0">Connected</span>
            <span className="text-emerald-400 dark:text-emerald-700">&middot;</span>
            <span className="font-mono text-[10.5px] truncate opacity-90">
              {activeAccount.displayPhoneNumber}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => handleNavClick('whatsapp')}
            className="w-full px-4 py-2 border-b border-neutral-100 dark:border-neutral-800/70 bg-amber-50/60 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/35 flex items-center gap-2 text-[11px] text-amber-800 dark:text-amber-300 shrink-0 transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-medium truncate">No WhatsApp</span>
            <span className="text-amber-400 dark:text-amber-700">&middot;</span>
            <span className="truncate opacity-85">Setup</span>
          </button>
        )}

        {/* Grouped Single-Line Navigation */}
        <nav className="flex-1 px-3 py-2.5 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgba(163,163,163,0.35)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-300/70 dark:[&::-webkit-scrollbar-thumb]:bg-neutral-700/70 [&::-webkit-scrollbar-track]:bg-transparent">
          {navSections.map((section, sectionIdx) => (
            <div key={section.title} className={sectionIdx > 0 ? 'mt-3.5' : ''}>
              <p className="px-2.5 pb-1 text-[10.5px] font-medium text-neutral-400 dark:text-neutral-500">
                {section.title}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      title={item.title || item.label}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 font-medium'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100/80 dark:hover:bg-neutral-800/60 font-normal'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-neutral-400 dark:text-neutral-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Slim Support Helpline Line (only when a real number exists) */}
        {helplinePhone && (
          <div className="px-4 py-2 border-t border-neutral-100 dark:border-neutral-800/70 flex items-center justify-between gap-2 text-[11px] shrink-0">
            <span className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 shrink-0">
              <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Helpline</span>
            </span>
            <span className="font-mono text-[10.5px] font-medium text-neutral-700 dark:text-neutral-300 truncate">
              {helplinePhone}
            </span>
          </div>
        )}

        {/* In-App PWA Install Widget */}
        <PWAInstallButton variant="sidebar" />

        {/* Clean Unclipped Footer */}
        <div className="px-3 py-2.5 border-t border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-900/60 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-7 h-7 rounded-full bg-neutral-200/80 dark:bg-neutral-800 flex items-center justify-center text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 shrink-0">
                {userProfile?.displayName ? userProfile.displayName.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="min-w-0 flex-1 text-left">
                <p
                  className="text-xs font-medium text-neutral-900 dark:text-white leading-tight truncate"
                  title={userProfile?.displayName || 'User'}
                >
                  {userProfile?.displayName || 'User'}
                </p>
                <p className="text-[10.5px] text-neutral-500 dark:text-neutral-400 leading-tight truncate">
                  {userRoleLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={handleOpenChangePass}
                title="Change Password"
                className="p-1.5 text-neutral-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-md hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                className="p-1.5 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 rounded-md hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => signOut()}
                title="Sign out"
                className="p-1.5 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="px-1 pt-1.5 border-t border-neutral-200/50 dark:border-neutral-800/60 flex items-center justify-center gap-2 text-[10.5px] text-neutral-400 dark:text-neutral-500">
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState({}, '', '/privacy-policy');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors whitespace-nowrap"
            >
              Privacy
            </a>
            <span className="text-neutral-300 dark:text-neutral-700">&middot;</span>
            <a
              href="/faq"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState({}, '', '/faq');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors whitespace-nowrap"
            >
              FAQ &amp; Guide
            </a>
            <span className="text-neutral-300 dark:text-neutral-700">&middot;</span>
            <a
              href="/terms-of-service"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState({}, '', '/terms-of-service');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors whitespace-nowrap"
            >
              Terms
            </a>
          </div>
        </div>
      </aside>

      {/* Change Password Modal for logged-in user */}
      {isChangePassOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-scaleIn">
            <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/60 dark:bg-neutral-850">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-neutral-900 dark:text-white text-sm">
                    Change Password
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Verify your current password and set a new password
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsChangePassOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleChangePassSubmit} className="p-5 space-y-4 text-xs">
              {passError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 flex items-start space-x-2 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold text-[11px]">{passError}</span>
                </div>
              )}

              {passSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 flex items-start space-x-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <div className="text-[11px]">
                    <p className="font-bold">{passSuccess}</p>
                    <p className="text-[10px] mt-0.5 opacity-90">Your password has been updated successfully.</p>
                  </div>
                </div>
              )}

              <div className="p-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                <span className="text-[11px] text-neutral-500 block">Logged In Account:</span>
                <span className="font-semibold text-neutral-900 dark:text-white">
                  {userProfile?.displayName} ({userProfile?.phone || userProfile?.email || userProfile?.uid})
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                    Current / Old Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowOldPass(!showOldPass)}
                    className="text-[10px] text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 flex items-center space-x-1 cursor-pointer"
                  >
                    {showOldPass ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showOldPass ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showOldPass ? 'text' : 'password'}
                    required
                    placeholder="Enter current old password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono text-xs pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOldPass(!showOldPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                    New Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="text-[10px] text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 flex items-center space-x-1 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showNewPass ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Enter new password (min 6 characters)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono text-xs pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Confirm New Password
                </label>
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono text-xs"
                />
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsChangePassOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passLoading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer flex items-center space-x-1.5 disabled:opacity-60"
                >
                  {passLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save New Password</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4-Digit Security PIN Modal for WhatsApp Numbers access */}
      <WhatsAppPinModal
        isOpen={isPinModalOpen}
        onSuccess={() => {
          setIsPinModalOpen(false);
          setCurrentTab('whatsapp');
          setIsMobileOpen(false);
        }}
        onClose={() => setIsPinModalOpen(false)}
      />
    </>
  );
};
