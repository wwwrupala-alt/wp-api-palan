import React, { useEffect, useState } from 'react';
import {
  Crown,
  Users,
  Smartphone,
  Send,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  RefreshCw,
  Plus,
  Search,
  LogIn,
  Edit,
  Trash2,
  KeyRound,
  Layers,
  Terminal,
  Settings,
  Calendar,
  Zap,
  Activity,
  X,
  Loader2,
  Check,
  ChevronRight,
  UserCheck,
  Ban,
  Building,
  Save,
  Copy,
  Eye,
  EyeOff,
  Minus,
  TrendingDown,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  ArrowUpDown,
  Bot,
  Radio,
  MessageSquare,
  Workflow,
  Upload,
  Image as ImageIcon,
  Phone,
  Wallet,
  Globe,
  ExternalLink,
  HelpCircle,
  Target,
  Webhook,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { MasterApiHealthDashboard } from '../components/MasterApiHealthDashboard.tsx';
import type { SaaSPlan, AuditLog } from '../types/index.ts';

interface AdminTenantItem {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  contactPhone?: string;
  logoUrl?: string;
  businessName?: string;
  displayPassword?: string;
  role: string;
  organizationId: string;
  canAccessWallet?: boolean;
  canAccessSettingsMetaApi?: boolean;
  canAccessAutomations?: boolean;
  canWatchWorkspaceLive?: boolean;
  canAccessInbox?: boolean;
  canAccessDripCampaigns?: boolean;
  canAccessCrmLeads?: boolean;
  canAccessVoiceAiApi?: boolean;
  subscription?: {
    planId?: string;
    planName?: string;
    maxWhatsAppNumbers?: number;
    maxUsers?: number;
    maxMonthlyBroadcasts?: number;
    expiresAt?: string;
    status?: string;
  };
  usersCount?: number;
  whatsAppCount?: number;
  campaignsCount?: number;
  customDomain?: string;
  customBrandName?: string;
  customLogoUrl?: string;
  supportEmail?: string;
  cnameVerified?: boolean;
  createdAt: string;
}

export const MasterAdminPage: React.FC = () => {
  const { impersonateAdmin, impersonateUser, userProfile, getServerNow } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<'admins' | 'plans' | 'features' | 'audit' | 'health'>('admins');
  const [loading, setLoading] = useState(true);

  // Overview metrics
  const [overview, setOverview] = useState<any>({
    totalAdmins: 0,
    activeAdmins: 0,
    suspendedAdmins: 0,
    totalUsers: 0,
    activeUsers: 0,
    totalWhatsAppNumbers: 0,
    totalCampaigns: 0,
    totalMessages: 0,
    totalDelivered: 0,
    expiringPlans: 0,
    systemHealth: 'HEALTHY',
    version: '3.2.0 (Multi-Tenant Enterprise)',
  });

  // Admins List & Advanced Filters
  const [admins, setAdmins] = useState<AdminTenantItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [validityFilter, setValidityFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [whatsappFilter, setWhatsappFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');

  // Plans List
  const [plans, setPlans] = useState<SaaSPlan[]>([]);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Feature Flags
  const [features, setFeatures] = useState<Record<string, boolean>>({
    campaign_analytics: true,
    automations_bot: true,
    coexistence_mode: true,
    embedded_signup: true,
    export_data: true,
    api_webhooks: true,
  });

  // Modal: Create Admin
  const [isCreateAdminOpen, setIsCreateAdminOpen] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newBusinessName, setNewBusinessName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPhone, setNewAdminPhone] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('Admin@12345');
  const [newPlanId, setNewPlanId] = useState('plan_pro');
  const [newValidityDays, setNewValidityDays] = useState(30);
  const [newMaxWhatsApp, setNewMaxWhatsApp] = useState(1);
  const [newMaxUsers, setNewMaxUsers] = useState(10);
  const [newCanAccessSettings, setNewCanAccessSettings] = useState(true);
  const [newCanAccessAutomations, setNewCanAccessAutomations] = useState(true);
  const [newCanWatchWorkspaceLive, setNewCanWatchWorkspaceLive] = useState(true);
  const [newCanAccessInbox, setNewCanAccessInbox] = useState(true);
  const [newCanAccessDripCampaigns, setNewCanAccessDripCampaigns] = useState(true);
  const [newCanAccessWallet, setNewCanAccessWallet] = useState(true);
  const [newCanAccessCrmLeads, setNewCanAccessCrmLeads] = useState(true);
  const [newCanAccessVoiceAiApi, setNewCanAccessVoiceAiApi] = useState(false);
  const [newAdminLogoUrl, setNewAdminLogoUrl] = useState('');
  const [newAdminContactPhone, setNewAdminContactPhone] = useState('');
  const [newCustomDomain, setNewCustomDomain] = useState('');
  const [newCustomBrandName, setNewCustomBrandName] = useState('');
  const [newSupportEmail, setNewSupportEmail] = useState('');

  // Logo upload from PC helper with auto-optimization for both rectangular & square shapes
  const handleLogoUpload = (file: File | undefined, mode: 'new' | 'edit') => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.showError('Invalid Image', 'Please choose a valid image file (PNG, JPG, SVG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 450;
        const MAX_HEIGHT = 200;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH || height > MAX_HEIGHT) {
          const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const optimized = canvas.toDataURL('image/png');
          if (mode === 'new') {
            setNewAdminLogoUrl(optimized);
          } else {
            setEditAdminLogoUrl(optimized);
          }
          toast.showSuccess('Logo Selected', 'Logo loaded and optimized successfully from PC.');
        } else {
          if (mode === 'new') {
            setNewAdminLogoUrl(rawDataUrl);
          } else {
            setEditAdminLogoUrl(rawDataUrl);
          }
        }
      };
      img.onerror = () => {
        if (mode === 'new') {
          setNewAdminLogoUrl(rawDataUrl);
        } else {
          setEditAdminLogoUrl(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Success Dialog: Created Admin Credentials
  const [createdAdminSuccess, setCreatedAdminSuccess] = useState<{
    name: string;
    phone: string;
    email: string;
    password: string;
    uid: string;
    organizationId?: string;
    expiresAt?: string;
    validityDays?: number;
    logoUrl?: string;
    contactPhone?: string;
  } | null>(null);
  const [copiedSuccessCredentials, setCopiedSuccessCredentials] = useState(false);

  // Modal: Edit Admin / Renew Plan / Reduce Validity
  const [editingAdmin, setEditingAdmin] = useState<AdminTenantItem | null>(null);
  const [validityMode, setValidityMode] = useState<'adjust_days' | 'set_exact_days' | 'pick_date'>('adjust_days');
  const [adjustType, setAdjustType] = useState<'add' | 'reduce'>('add');
  const [editDaysToAdd, setEditDaysToAdd] = useState(30);
  const [directDaysInput, setDirectDaysInput] = useState(30);
  const [customDateInput, setCustomDateInput] = useState('');
  const [editMaxWhatsApp, setEditMaxWhatsApp] = useState(5);
  const [editMaxUsers, setEditMaxUsers] = useState(10);
  const [editPlanName, setEditPlanName] = useState('');
  const [editStatus, setEditStatus] = useState<string>('active');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBusinessName, setEditBusinessName] = useState('');
  const [editAdminLogoUrl, setEditAdminLogoUrl] = useState('');
  const [editAdminContactPhone, setEditAdminContactPhone] = useState('');
  const [editCustomDomain, setEditCustomDomain] = useState('');
  const [editCustomBrandName, setEditCustomBrandName] = useState('');
  const [editSupportEmail, setEditSupportEmail] = useState('');
  const [verifyingDns, setVerifyingDns] = useState(false);
  const [dnsVerifyResult, setDnsVerifyResult] = useState<{ verified: boolean; domain?: string; targetCname?: string; message?: string; records?: string[] } | null>(null);
  const [dnsGuideModalDomain, setDnsGuideModalDomain] = useState<string | null>(null);
  const [editCanAccessSettings, setEditCanAccessSettings] = useState(true);
  const [editCanAccessAutomations, setEditCanAccessAutomations] = useState(true);
  const [editCanWatchWorkspaceLive, setEditCanWatchWorkspaceLive] = useState(true);
  const [editCanAccessInbox, setEditCanAccessInbox] = useState(true);
  const [editCanAccessDripCampaigns, setEditCanAccessDripCampaigns] = useState(true);
  const [editCanAccessWallet, setEditCanAccessWallet] = useState(true);
  const [editCanAccessCrmLeads, setEditCanAccessCrmLeads] = useState(true);
  const [editCanAccessVoiceAiApi, setEditCanAccessVoiceAiApi] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal: Reset Password
  const [resettingAdmin, setResettingAdmin] = useState<AdminTenantItem | null>(null);
  const [newPassInput, setNewPassInput] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  // Modal: Delete Admin
  const [deletingAdmin, setDeletingAdmin] = useState<AdminTenantItem | null>(null);
  const [isDeletingAdmin, setIsDeletingAdmin] = useState(false);

  // Modal: View Team Users of Admin & Direct Watch
  const [viewingAdminUsers, setViewingAdminUsers] = useState<AdminTenantItem | null>(null);
  const [adminUsersList, setAdminUsersList] = useState<any[]>([]);
  const [loadingAdminUsers, setLoadingAdminUsers] = useState(false);
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);
  const [revealUserPasswordId, setRevealUserPasswordId] = useState<string | null>(null);

  // Modal: Reset Team User Password (from Master Admin)
  const [resettingTenantUser, setResettingTenantUser] = useState<any | null>(null);
  const [newUserPassInput, setNewUserPassInput] = useState('');
  const [savingUserPass, setSavingUserPass] = useState(false);

  // Reveal Admin password toggle map
  const [revealedAdminPassUids, setRevealedAdminPassUids] = useState<Record<string, boolean>>({});

  // Load all master data
  const loadMasterData = async () => {
    setLoading(true);
    const ts = Date.now();
    try {
      const [ovRes, admRes, plnRes, audRes, featRes] = await Promise.all([
        fetch(`/api/master/overview?refresh=true&t=${ts}`),
        fetch(`/api/master/admins?refresh=true&t=${ts}`),
        fetch(`/api/master/plans?refresh=true&t=${ts}`),
        fetch(`/api/master/audit-logs?refresh=true&t=${ts}`),
        fetch(`/api/master/features?refresh=true&t=${ts}`),
      ]);

      if (ovRes.ok) setOverview(await ovRes.json());
      if (admRes.ok) {
        const d = await admRes.json();
        setAdmins(d.admins || []);
      }
      if (plnRes.ok) {
        const d = await plnRes.json();
        setPlans(d.plans || []);
      }
      if (audRes.ok) {
        const d = await audRes.json();
        setAuditLogs(d.logs || []);
      }
      if (featRes.ok) {
        const d = await featRes.json();
        setFeatures(d.features || {});
      }
    } catch (err) {
      console.warn('Failed to load master admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMasterData();
  }, []);

  // Quick status counts for filter chips
  const nowMs = Date.now();
  const totalCount = admins.length;
  const activeCount = admins.filter((a) => a.subscription?.status !== 'suspended').length;
  const suspendedCount = admins.filter((a) => a.subscription?.status === 'suspended').length;
  const expiredCount = admins.filter((a) => {
    const exp = a.subscription?.expiresAt;
    if (!exp || isNaN(new Date(exp).getTime())) return false;
    const diff = Math.ceil((new Date(exp).getTime() - nowMs) / (1000 * 60 * 60 * 24));
    return new Date(exp).getTime() < nowMs || diff <= 0;
  }).length;
  const expiringSoonCount = admins.filter((a) => {
    const exp = a.subscription?.expiresAt;
    if (!exp || isNaN(new Date(exp).getTime())) return false;
    const diff = Math.ceil((new Date(exp).getTime() - nowMs) / (1000 * 60 * 60 * 24));
    return new Date(exp).getTime() >= nowMs && diff > 0 && diff <= 7;
  }).length;

  // Available unique plans across admins & registered plans
  const availablePlanNames = Array.from(
    new Set(
      admins
        .map((a) => a.subscription?.planName || 'Professional')
        .concat(plans.map((p) => p.name))
        .filter(Boolean)
    )
  );

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'all' ||
    validityFilter !== 'all' ||
    planFilter !== 'all' ||
    whatsappFilter !== 'all' ||
    sortBy !== 'newest';

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setValidityFilter('all');
    setPlanFilter('all');
    setWhatsappFilter('all');
    setSortBy('newest');
  };

  // Filtered & Sorted Admins
  const filteredAdmins = admins
    .filter((adm) => {
      // 1. Search Query
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (adm.displayName || '').toLowerCase().includes(q) ||
        (adm.email || '').toLowerCase().includes(q) ||
        (adm.phone || '').includes(q) ||
        (adm.organizationId || '').toLowerCase().includes(q) ||
        (adm.subscription?.planName || '').toLowerCase().includes(q);

      if (!matchesSearch) return false;

      // 2. Status Filter
      const isSuspended = adm.subscription?.status === 'suspended';
      if (statusFilter === 'active' && isSuspended) return false;
      if (statusFilter === 'suspended' && !isSuspended) return false;

      // 3. Validity Filter
      const expiresAt = adm.subscription?.expiresAt;
      const hasExpiry = Boolean(expiresAt && !isNaN(new Date(expiresAt).getTime()));
      const daysRemaining = hasExpiry
        ? Math.max(0, Math.ceil((new Date(expiresAt!).getTime() - nowMs) / (1000 * 60 * 60 * 24)))
        : null;
      const isExpired = hasExpiry && (new Date(expiresAt!).getTime() < nowMs || daysRemaining === 0);

      if (validityFilter === 'expired' && !isExpired) return false;
      if (validityFilter === 'expiring_7' && (isExpired || daysRemaining === null || daysRemaining > 7)) return false;
      if (validityFilter === 'expiring_15' && (isExpired || daysRemaining === null || daysRemaining > 15)) return false;
      if (validityFilter === 'active_valid' && (isExpired || (daysRemaining !== null && daysRemaining <= 15))) return false;
      if (validityFilter === 'unlimited' && hasExpiry) return false;

      // 4. Plan Filter
      if (planFilter !== 'all') {
        const adminPlan = (adm.subscription?.planName || 'Professional').toLowerCase();
        if (adminPlan !== planFilter.toLowerCase()) return false;
      }

      // 5. WhatsApp Numbers Filter
      const waCount = adm.whatsAppCount || 0;
      if (whatsappFilter === 'with_numbers' && waCount === 0) return false;
      if (whatsappFilter === 'no_numbers' && waCount > 0) return false;

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === 'validity_asc') {
        const expA = a.subscription?.expiresAt ? new Date(a.subscription.expiresAt).getTime() : 9999999999999;
        const expB = b.subscription?.expiresAt ? new Date(b.subscription.expiresAt).getTime() : 9999999999999;
        return expA - expB;
      }
      if (sortBy === 'validity_desc') {
        const expA = a.subscription?.expiresAt ? new Date(a.subscription.expiresAt).getTime() : 0;
        const expB = b.subscription?.expiresAt ? new Date(b.subscription.expiresAt).getTime() : 0;
        return expB - expA;
      }
      if (sortBy === 'users_desc') {
        return (b.usersCount || 0) - (a.usersCount || 0);
      }
      if (sortBy === 'name_asc') {
        return (a.displayName || '').localeCompare(b.displayName || '');
      }
      return 0;
    });

  const cleanNewAdminPhone = newAdminPhone.trim().replace(/[^0-9]/g, '');
  const cleanNewAdminEmail = newAdminEmail.trim().toLowerCase();
  const duplicatePhoneAdmin = cleanNewAdminPhone
    ? admins.find((a) => String(a.phone || '').trim().replace(/[^0-9]/g, '') === cleanNewAdminPhone)
    : undefined;
  const duplicateEmailAdmin = cleanNewAdminEmail
    ? admins.find((a) => String(a.email || '').trim().toLowerCase() === cleanNewAdminEmail)
    : undefined;

  // Handle Create Admin
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminName.trim() || !newAdminPassword.trim() || (!newAdminEmail.trim() && !newAdminPhone.trim())) {
      toast.showWarning('Missing Details', 'Please fill name, email/mobile and initial password.');
      return;
    }

    if (duplicatePhoneAdmin) {
      toast.showError(
        'Mobile Number Already Registered',
        `${newAdminPhone.trim()} already belongs to "${duplicatePhoneAdmin.businessName || duplicatePhoneAdmin.customBrandName || duplicatePhoneAdmin.displayName}". Please use a different mobile number.`
      );
      return;
    }

    if (duplicateEmailAdmin) {
      toast.showError(
        'Email Already Registered',
        `${newAdminEmail.trim()} already belongs to "${duplicateEmailAdmin.businessName || duplicateEmailAdmin.customBrandName || duplicateEmailAdmin.displayName}". Please use a different email.`
      );
      return;
    }

    setCreatingAdmin(true);
    try {
      const res = await fetch('/api/master/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminName: newAdminName.trim(),
          businessName: newBusinessName.trim() || `${newAdminName}'s Workspace`,
          email: newAdminEmail.trim(),
          phone: newAdminPhone.trim(),
          password: newAdminPassword.trim(),
          planId: newPlanId,
          validityDays: Number(newValidityDays),
          maxWhatsAppNumbers: Number(newMaxWhatsApp),
          maxUsers: Number(newMaxUsers),
          canAccessSettingsMetaApi: newCanAccessSettings,
          canAccessAutomations: newCanAccessAutomations,
          canWatchWorkspaceLive: newCanWatchWorkspaceLive,
          canAccessInbox: newCanAccessInbox,
          canAccessDripCampaigns: newCanAccessDripCampaigns,
          canAccessWallet: newCanAccessWallet,
          canAccessCrmLeads: newCanAccessCrmLeads,
          canAccessVoiceAiApi: newCanAccessVoiceAiApi,
          logoUrl: newAdminLogoUrl,
          contactPhone: newAdminContactPhone.trim() || newAdminPhone.trim(),
          customDomain: newCustomDomain.trim().toLowerCase(),
          customBrandName: newCustomBrandName.trim() || newBusinessName.trim() || newAdminName.trim(),
          customLogoUrl: newAdminLogoUrl,
          supportPhone: newAdminContactPhone.trim() || newAdminPhone.trim(),
          supportEmail: newSupportEmail.trim() || newAdminEmail.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create Admin.');
      }

      toast.showSuccess(
        'Admin Created Successfully!',
        `${newAdminName} has been provisioned with a fresh 0-data tenant workspace.`
      );
      
      const createdInfo = {
        name: newAdminName.trim(),
        phone: data.admin?.phone || newAdminPhone.trim(),
        email: data.admin?.email || newAdminEmail.trim(),
        password: newAdminPassword.trim(),
        uid: data.admin?.uid || '',
        organizationId: data.admin?.organizationId,
        expiresAt: data.admin?.expiresAt,
        validityDays: data.admin?.validityDays || Number(newValidityDays) || 30,
        logoUrl: data.admin?.logoUrl || newAdminLogoUrl,
        contactPhone: data.admin?.contactPhone || newAdminContactPhone.trim() || newAdminPhone.trim(),
        customDomain: data.admin?.customDomain || newCustomDomain.trim().toLowerCase(),
        customBrandName: data.admin?.customBrandName || newCustomBrandName.trim(),
      };

      setCreatedAdminSuccess(createdInfo);
      setIsCreateAdminOpen(false);
      setNewAdminName('');
      setNewBusinessName('');
      setNewAdminEmail('');
      setNewAdminPhone('');
      setNewAdminContactPhone('');
      setNewAdminLogoUrl('');
      setNewCustomDomain('');
      setNewCustomBrandName('');
      setNewSupportEmail('');
      setNewAdminPassword('Admin@12345');
      setNewMaxWhatsApp(1);
      setNewValidityDays(30);
      setNewCanAccessSettings(true);
      setNewCanAccessAutomations(true);
      setNewCanWatchWorkspaceLive(true);
      setNewCanAccessInbox(true);
      setNewCanAccessDripCampaigns(true);
      setNewCanAccessWallet(true);
      setNewCanAccessCrmLeads(true);
      setNewCanAccessVoiceAiApi(false);
      await loadMasterData();
    } catch (err: any) {
      toast.showError('Creation Error', err.message || 'Could not create Admin.');
    } finally {
      setCreatingAdmin(false);
    }
  };

  // Open Edit Admin Modal with initial values
  const handleOpenEditAdmin = (adm: AdminTenantItem) => {
    setEditingAdmin(adm);
    setValidityMode('adjust_days');
    setAdjustType('add');
    setEditDaysToAdd(0);

    const currentExpiry = adm.subscription?.expiresAt;
    const currentDaysLeft = currentExpiry
      ? Math.max(0, Math.ceil((new Date(currentExpiry).getTime() - Date.now()) / 86400000))
      : 30;
    setDirectDaysInput(currentDaysLeft);

    if (currentExpiry) {
      const d = new Date(currentExpiry);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      setCustomDateInput(`${yyyy}-${mm}-${dd}`);
    } else {
      const d = new Date(Date.now() + 30 * 86400000);
      setCustomDateInput(d.toISOString().split('T')[0]);
    }

    setEditMaxWhatsApp(adm.subscription?.maxWhatsAppNumbers || 5);
    setEditMaxUsers(adm.subscription?.maxUsers || 10);
    setEditPlanName(adm.subscription?.planName || 'Professional');
    setEditStatus(adm.subscription?.status || 'active');
    setEditCanAccessSettings(adm.canAccessSettingsMetaApi !== false);
    setEditCanAccessAutomations(adm.canAccessAutomations !== false);
    setEditCanWatchWorkspaceLive(adm.canWatchWorkspaceLive !== false);
    setEditCanAccessInbox(adm.canAccessInbox !== false);
    setEditCanAccessDripCampaigns(adm.canAccessDripCampaigns !== false);
    setEditCanAccessWallet(adm.canAccessWallet !== false);
    setEditCanAccessCrmLeads(adm.canAccessCrmLeads !== false);
    setEditCanAccessVoiceAiApi(adm.canAccessVoiceAiApi === true);
    setEditDisplayName(adm.displayName || '');
    setEditBusinessName(adm.businessName || '');
    setEditAdminLogoUrl(adm.logoUrl || adm.customLogoUrl || '');
    setEditAdminContactPhone(adm.contactPhone || adm.phone || '');
    setEditCustomDomain(adm.customDomain || '');
    setEditCustomBrandName(adm.customBrandName || adm.businessName || '');
    setEditSupportEmail(adm.supportEmail || adm.email || '');
    setDnsVerifyResult(adm.cnameVerified ? { verified: true, domain: adm.customDomain, targetCname: 'wabacloud.in', message: 'CNAME verified pointing to wabacloud.in' } : null);
  };

  // Live CNAME verification helper for Master Admin
  const handleVerifyDns = async (domainToVerify: string) => {
    if (!domainToVerify || !domainToVerify.trim()) {
      toast.showWarning('Domain Missing', 'Please enter a custom domain first to verify CNAME.');
      return;
    }
    setVerifyingDns(true);
    setDnsVerifyResult(null);
    try {
      const res = await fetch('/api/whitelabel/verify-dns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: domainToVerify.trim().toLowerCase(), targetCname: 'wabacloud.in' }),
      });
      const data = await res.json();
      setDnsVerifyResult(data);
      if (data.verified) {
        toast.showSuccess('CNAME Verified!', `Domain ${data.domain} is successfully pointing to ${data.targetCname}.`);
      } else {
        toast.showWarning('CNAME Pending', data.message || 'DNS CNAME not yet detected. DNS changes can take up to 30 mins to propagate.');
      }
    } catch (err: any) {
      toast.showError('Verification Error', err.message || 'DNS check failed.');
    } finally {
      setVerifyingDns(false);
    }
  };

  // Handle Edit Admin / Renew / Reduce Validity
  const handleSaveEditAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;

    setSavingEdit(true);
    try {
      const payload: any = {
        status: editStatus,
        planName: editPlanName,
        displayName: editDisplayName.trim() || editingAdmin.displayName,
        businessName: editBusinessName.trim() || editCustomBrandName.trim(),
        logoUrl: editAdminLogoUrl,
        contactPhone: editAdminContactPhone.trim(),
        customDomain: editCustomDomain.trim().toLowerCase(),
        customBrandName: editCustomBrandName.trim() || editBusinessName.trim() || editDisplayName.trim() || editingAdmin.displayName,
        customLogoUrl: editAdminLogoUrl,
        supportPhone: editAdminContactPhone.trim(),
        supportEmail: editSupportEmail.trim(),
        cnameVerified: Boolean(dnsVerifyResult?.verified),
        maxWhatsAppNumbers: Number(editMaxWhatsApp),
        maxUsers: Number(editMaxUsers),
        canAccessSettingsMetaApi: editCanAccessSettings,
        canAccessAutomations: editCanAccessAutomations,
        canWatchWorkspaceLive: editCanWatchWorkspaceLive,
        canAccessInbox: editCanAccessInbox,
        canAccessDripCampaigns: editCanAccessDripCampaigns,
        canAccessWallet: editCanAccessWallet,
        canAccessCrmLeads: editCanAccessCrmLeads,
        canAccessVoiceAiApi: editCanAccessVoiceAiApi,
      };

      if (validityMode === 'pick_date' && customDateInput) {
        payload.targetExpiresAt = new Date(`${customDateInput}T23:59:59.999Z`).toISOString();
      } else if (validityMode === 'set_exact_days') {
        payload.setTotalDaysRemaining = Math.max(0, Number(directDaysInput));
      } else {
        // adjust_days
        const delta = adjustType === 'reduce' ? -Math.abs(Number(editDaysToAdd)) : Math.abs(Number(editDaysToAdd));
        payload.extendDays = delta;
      }

      const res = await fetch(`/api/master/admins/${editingAdmin.uid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update Admin.');
      }

      const actionText =
        validityMode === 'adjust_days' && Number(editDaysToAdd) > 0 && adjustType === 'reduce'
          ? `validity reduced by ${Math.abs(Number(editDaysToAdd))} days`
          : validityMode === 'pick_date'
          ? `expiry date updated to ${customDateInput}`
          : validityMode === 'set_exact_days'
          ? `validity set to ${directDaysInput} days`
          : validityMode === 'adjust_days' && Number(editDaysToAdd) > 0
          ? `validity extended by ${Math.abs(Number(editDaysToAdd))} days`
          : 'details updated';

      toast.showSuccess('Admin Updated', `${editDisplayName.trim() || editingAdmin.displayName}: ${actionText}.`);
      setEditingAdmin(null);
      await loadMasterData();
    } catch (err: any) {
      toast.showError('Update Error', err.message || 'Could not update Admin.');
    } finally {
      setSavingEdit(false);
    }
  };

  // Handle Password Reset
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingAdmin || !newPassInput.trim()) return;

    setSavingPass(true);
    try {
      const res = await fetch(`/api/master/admins/${resettingAdmin.uid}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: newPassInput.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to reset password.');
      }

      toast.showSuccess('Password Reset', `New password saved securely for ${resettingAdmin.displayName}.`);
      setResettingAdmin(null);
    } catch (err: any) {
      toast.showError('Reset Error', err.message || 'Could not reset password.');
    } finally {
      setSavingPass(false);
    }
  };

  // Toggle Suspend / Activate
  const handleToggleAdminStatus = async (adm: AdminTenantItem) => {
    const isCurrentlySuspended = adm.subscription?.status === 'suspended';
    const newStatus = isCurrentlySuspended ? 'active' : 'suspended';

    try {
      const res = await fetch(`/api/master/admins/${adm.uid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error('Status update failed');
      toast.showSuccess(
        newStatus === 'active' ? 'Admin Activated' : 'Admin Suspended',
        `${adm.displayName} is now ${newStatus}.`
      );
      await loadMasterData();
    } catch (err: any) {
      toast.showError('Status Error', err.message);
    }
  };

  // Handle Impersonation ("LOGIN AS ADMIN")
  const handleImpersonate = async (adm: AdminTenantItem) => {
    try {
      await impersonateAdmin(adm.uid);
      toast.showSuccess(
        'Impersonation Started',
        `You are now viewing ${adm.displayName}'s tenant dashboard. A top bar is provided to return to Master Admin anytime.`
      );
    } catch (err: any) {
      toast.showError('Impersonation Failed', err.message);
    }
  };

  // Handle Delete Admin Confirm
  const handleDeleteAdminConfirm = async () => {
    if (!deletingAdmin) return;
    setIsDeletingAdmin(true);
    try {
      const res = await fetch(`/api/master/admins/${deletingAdmin.uid}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete admin.');
      }
      toast.showSuccess('Admin Deleted', `${deletingAdmin.displayName} and workspace deleted successfully.`);
      setDeletingAdmin(null);
      await loadMasterData();
    } catch (err: any) {
      toast.showError('Delete Failed', err.message);
    } finally {
      setIsDeletingAdmin(false);
    }
  };

  // Open Team Users under an Admin
  const handleOpenAdminUsers = async (adm: AdminTenantItem) => {
    setViewingAdminUsers(adm);
    setLoadingAdminUsers(true);
    try {
      const res = await fetch(
        `/api/admin/users?orgId=${encodeURIComponent(adm.organizationId)}&adminId=${encodeURIComponent(adm.uid || '')}`,
        {
          headers: {
            'x-organization-id': adm.organizationId,
            ...(adm.uid ? { 'x-admin-id': adm.uid } : {}),
            'x-is-master': 'true',
          },
        }
      );
      const data = await res.json();
      if (res.ok && data.users) {
        setAdminUsersList(data.users);
      } else {
        setAdminUsersList([]);
      }
    } catch (err) {
      setAdminUsersList([]);
    } finally {
      setLoadingAdminUsers(false);
    }
  };

  // Direct Watch Team User under an Admin ("uska bi tenants dekh shake dairek")
  const handleDirectWatchUser = async (user: any) => {
    try {
      await impersonateUser(user.uid);
      setViewingAdminUsers(null);
      toast.showSuccess(
        'Watching Team User',
        `Logged in as ${user.displayName || user.name}. You are viewing their live tenant workspace. Use top banner to return.`
      );
    } catch (err: any) {
      toast.showError('Watch Failed', err.message);
    }
  };

  // Save Team User Password (from Master Admin modal)
  const handleSaveUserPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingTenantUser || !newUserPassInput.trim()) return;
    setSavingUserPass(true);
    try {
      const res = await fetch(`/api/admin/users/${resettingTenantUser.uid}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': resettingTenantUser.organizationId,
          'x-is-master': 'true',
        },
        body: JSON.stringify({ newPassword: newUserPassInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update user password.');
      }
      toast.showSuccess('Password Updated', `New password saved for ${resettingTenantUser.displayName || 'user'}.`);
      setResettingTenantUser(null);
      if (viewingAdminUsers) {
        await handleOpenAdminUsers(viewingAdminUsers);
      }
    } catch (err: any) {
      toast.showError('Error', err.message);
    } finally {
      setSavingUserPass(false);
    }
  };

  // Delete Team User from Master Admin
  const handleDeleteTenantUser = async (user: any) => {
    if (!window.confirm(`Are you sure you want to delete user ${user.displayName || user.name || user.email || 'this user'}?`)) return;
    try {
      const res = await fetch(`/api/admin/users/${user.uid}`, {
        method: 'DELETE',
        headers: {
          'x-organization-id': user.organizationId || (viewingAdminUsers ? viewingAdminUsers.organizationId : ''),
          'x-is-master': 'true',
        },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete user.');
      }
      toast.showSuccess('User Deleted', `${user.displayName || 'User'} removed.`);
      if (viewingAdminUsers) {
        await handleOpenAdminUsers(viewingAdminUsers);
      }
      await loadMasterData();
    } catch (err: any) {
      toast.showError('Delete Failed', err.message);
    }
  };

  // Toggle Global Feature Flag
  const handleToggleFeature = async (featureKey: string) => {
    const updated = {
      ...features,
      [featureKey]: !features[featureKey],
    };
    setFeatures(updated);

    try {
      await fetch('/api/master/features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ features: updated }),
      });
      toast.showSuccess('Feature Updated', `Global flag for ${featureKey} has been synchronized across all tenants.`);
    } catch (err) {
      console.warn('Feature flag update warning:', err);
    }
  };

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto animate-fadeIn">
      {/* Top Banner: Master Control */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-600 via-amber-700 to-orange-700 text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 sm:gap-4">
        <div className="flex items-center space-x-3 sm:space-x-3.5">
          <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center font-bold text-white shadow-xs shrink-0">
            <Crown className="w-6 sm:w-7 h-6 sm:h-7" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center space-x-2 flex-wrap">
              <h2 className="text-base sm:text-xl font-bold tracking-tight">Master Admin Control Panel</h2>
              <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-white/25 text-white tracking-wide uppercase">
                Global Level 1
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-amber-100/90 mt-0.5">
              Multi-Tenant WhatsApp Platform Governance • Admins, Subscriptions &amp; Tenants
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={loadMasterData}
            className="flex-1 sm:flex-initial justify-center inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh All</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCreateAdminOpen(true)}
            className="flex-1 sm:flex-initial justify-center inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white text-amber-900 hover:bg-amber-50 text-xs font-bold shadow-md transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-amber-600" />
            <span>+ Create Admin</span>
          </button>
        </div>
      </div>

      {/* Global Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1 shadow-xs">
          <span className="text-neutral-500 font-medium">Total Admins</span>
          <p className="text-2xl font-bold text-amber-600 font-mono">{overview.totalAdmins}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">{overview.activeAdmins} Active</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1 shadow-xs">
          <span className="text-neutral-500 font-medium">Total Users</span>
          <p className="text-2xl font-bold text-purple-600 font-mono">{overview.totalUsers}</p>
          <span className="text-[10px] text-neutral-400">Under Admin Tenants</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1 shadow-xs">
          <span className="text-neutral-500 font-medium">WhatsApp Numbers</span>
          <p className="text-2xl font-bold text-emerald-600 font-mono">{overview.totalWhatsAppNumbers}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">Active Connections</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1 shadow-xs">
          <span className="text-neutral-500 font-medium">Total Campaigns</span>
          <p className="text-2xl font-bold text-blue-600 font-mono">{overview.totalCampaigns}</p>
          <span className="text-[10px] text-neutral-400">Broadcast executions</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1 shadow-xs">
          <span className="text-neutral-500 font-medium">Messages Sent</span>
          <p className="text-2xl font-bold text-neutral-900 dark:text-white font-mono">{overview.totalMessages}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">{overview.totalDelivered} Delivered</span>
        </div>

        <div
          onClick={() => setActiveTab('health')}
          className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1 shadow-xs hover:border-emerald-400 dark:hover:border-emerald-700 transition-all cursor-pointer group"
          title="Click to view real-time API health and webhook observability"
        >
          <div className="flex items-center justify-between">
            <span className="text-neutral-500 font-medium">API Health</span>
            <span className="text-[10px] text-emerald-600 font-bold group-hover:underline">Monitor &rarr;</span>
          </div>
          <p className="text-sm font-bold text-emerald-600 flex items-center space-x-1.5 mt-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Observability Live</span>
          </p>
          <span className="text-[10px] text-neutral-400 font-mono">Webhooks &bull; Meta API</span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-neutral-200 dark:border-neutral-800 space-x-6 text-xs font-semibold overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('admins')}
          className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'admins'
              ? 'border-amber-600 text-amber-600 dark:border-amber-400 dark:text-amber-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Admin Tenants Management ({admins.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('plans')}
          className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'plans'
              ? 'border-amber-600 text-amber-600 dark:border-amber-400 dark:text-amber-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>SaaS Plans &amp; Limits</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('features')}
          className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'features'
              ? 'border-amber-600 text-amber-600 dark:border-amber-400 dark:text-amber-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Global Feature Flags</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'audit'
              ? 'border-amber-600 text-amber-600 dark:border-amber-400 dark:text-amber-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>System Audit Logs ({auditLogs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('health')}
          className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'health'
              ? 'border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400 font-bold'
              : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
          }`}
        >
          <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
          <span>API Health &amp; Observability</span>
          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            REALTIME
          </span>
        </button>
      </div>

      {/* TAB 1: ADMIN TENANTS MANAGEMENT */}
      {activeTab === 'admins' && (
        <div className="space-y-4">
          {/* Quick Status Filter Chips */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setValidityFilter('all');
              }}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer shrink-0 flex items-center space-x-1.5 ${
                statusFilter === 'all' && validityFilter === 'all'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                  : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300'
              }`}
            >
              <span>All Admins</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                statusFilter === 'all' && validityFilter === 'all' ? 'bg-amber-700 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
              }`}>
                {totalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('active');
                setValidityFilter('all');
              }}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer shrink-0 flex items-center space-x-1.5 ${
                statusFilter === 'active' && validityFilter === 'all'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-emerald-300'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Active</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                statusFilter === 'active' && validityFilter === 'all' ? 'bg-emerald-700 text-white' : 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
              }`}>
                {activeCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('suspended');
                setValidityFilter('all');
              }}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer shrink-0 flex items-center space-x-1.5 ${
                statusFilter === 'suspended' && validityFilter === 'all'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                  : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-rose-300'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Suspended</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                statusFilter === 'suspended' && validityFilter === 'all' ? 'bg-rose-700 text-white' : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
              }`}>
                {suspendedCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setValidityFilter('expired');
                setStatusFilter('all');
              }}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer shrink-0 flex items-center space-x-1.5 ${
                validityFilter === 'expired'
                  ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                  : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-rose-300'
              }`}
            >
              <AlertTriangle className={`w-3.5 h-3.5 ${validityFilter === 'expired' ? 'text-white' : 'text-rose-500'}`} />
              <span>Expired (0 Days)</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                validityFilter === 'expired' ? 'bg-rose-800 text-white' : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
              }`}>
                {expiredCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setValidityFilter('expiring_7');
                setStatusFilter('all');
              }}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer shrink-0 flex items-center space-x-1.5 ${
                validityFilter === 'expiring_7'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                  : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-amber-300'
              }`}
            >
              <Clock className={`w-3.5 h-3.5 ${validityFilter === 'expiring_7' ? 'text-white' : 'text-amber-500'}`} />
              <span>Expiring Soon (&lt;7d)</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                validityFilter === 'expiring_7' ? 'bg-amber-700 text-white' : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
              }`}>
                {expiringSoonCount}
              </span>
            </button>
          </div>

          {/* Search, Multi-Filter & Sort Toolbar */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
              {/* Search Bar */}
              <div className="relative w-full sm:flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search by Admin name, mobile, email, Org ID, plan..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort By Dropdown */}
              <div className="flex items-center space-x-1.5 w-full sm:w-auto shrink-0">
                <span className="text-[11px] text-neutral-400 font-medium flex items-center space-x-1 shrink-0">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>Sort:</span>
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 text-xs text-neutral-800 dark:text-neutral-200 font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  <option value="newest">🆕 Newest Created First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="validity_asc">⏳ Validity: Expiring Soonest</option>
                  <option value="validity_desc">⏳ Validity: Max Days Remaining</option>
                  <option value="users_desc">👥 Most Team Users</option>
                  <option value="name_asc">🔤 Admin Name (A-Z)</option>
                </select>
              </div>
            </div>

            {/* Filter Dropdowns Grid */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/80">
              <div className="flex items-center space-x-1 text-[11px] font-bold text-neutral-500 dark:text-neutral-400 mr-1">
                <Filter className="w-3.5 h-3.5 text-amber-500" />
                <span>Filters:</span>
              </div>

              {/* 1. Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer ${
                  statusFilter !== 'all'
                    ? 'border-amber-400 bg-amber-50/60 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                <option value="all">Status: All ({admins.length})</option>
                <option value="active">Active Only ({activeCount})</option>
                <option value="suspended">Suspended Only ({suspendedCount})</option>
              </select>

              {/* 2. Validity / Expiry Filter */}
              <select
                value={validityFilter}
                onChange={(e) => setValidityFilter(e.target.value)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer ${
                  validityFilter !== 'all'
                    ? 'border-rose-400 bg-rose-50/60 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-bold'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                <option value="all">Validity: All</option>
                <option value="expired">⚠️ Expired (0 Days Remaining) ({expiredCount})</option>
                <option value="expiring_7">⏳ Expiring in ≤ 7 Days ({expiringSoonCount})</option>
                <option value="expiring_15">🗓️ Expiring in ≤ 15 Days</option>
                <option value="active_valid">✅ Valid (&gt; 15 Days)</option>
                <option value="unlimited">♾️ Unlimited Validity</option>
              </select>

              {/* 3. SaaS Plan Filter */}
              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer ${
                  planFilter !== 'all'
                    ? 'border-amber-400 bg-amber-50/60 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                <option value="all">Plan: All Plans</option>
                {availablePlanNames.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              {/* 4. WhatsApp Numbers Filter */}
              <select
                value={whatsappFilter}
                onChange={(e) => setWhatsappFilter(e.target.value)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer ${
                  whatsappFilter !== 'all'
                    ? 'border-blue-400 bg-blue-50/60 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                <option value="all">WhatsApp: All</option>
                <option value="with_numbers">📱 Connected Number (≥ 1)</option>
                <option value="no_numbers">🚫 No Number Connected (0)</option>
              </select>

              {/* Reset All Filters Button */}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 transition-colors cursor-pointer ml-auto"
                  title="Clear all active filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>

            {/* Active Results Summary */}
            <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1">
              <p>
                Showing <strong>{filteredAdmins.length}</strong> of <strong>{admins.length}</strong> Admin Tenants
                {hasActiveFilters && <span className="text-amber-600 dark:text-amber-400 font-semibold ml-1.5">(Filtered)</span>}
              </p>
            </div>
          </div>

          {/* Admins Table */}
          {loading ? (
            <div className="p-12 text-center text-neutral-500 flex flex-col items-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
              <span className="text-xs">Loading Admin tenants...</span>
            </div>
          ) : filteredAdmins.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs text-neutral-500 space-y-3">
              <p>No Admin accounts found matching your filters or search.</p>
              <div className="flex items-center justify-center space-x-2">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 font-semibold cursor-pointer flex items-center space-x-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear All Filters</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsCreateAdminOpen(true)}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                >
                  + Create New Admin
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 text-neutral-500 dark:text-neutral-400 uppercase text-[10px] tracking-wider font-semibold">
                      <th className="py-3 px-4">Admin / Workspace</th>
                      <th className="py-3 px-4">Login Mobile / Email</th>
                      <th className="py-3 px-4">SaaS Plan</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Tenant Usage</th>
                      <th className="py-3 px-4">Validity</th>
                      <th className="py-3 px-4 text-right">Master Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {filteredAdmins.map((adm) => {
                      const isSuspended = adm.subscription?.status === 'suspended';
                      const expiresAt = adm.subscription?.expiresAt;
                      let daysRemaining = 0;
                      if (expiresAt) {
                        const nowMs = getServerNow ? getServerNow() : Date.now();
                        daysRemaining = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - nowMs) / (1000 * 60 * 60 * 24)));
                      }

                      return (
                        <tr key={adm.uid} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/40 transition-colors">
                          {/* Name & Org */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-2.5">
                              {adm.logoUrl ? (
                                <div className="h-9 max-w-[64px] min-w-[36px] rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-0.5 shrink-0 shadow-2xs flex items-center justify-center">
                                  <img src={adm.logoUrl} alt="Logo" className="max-h-8 max-w-[58px] w-auto h-auto object-contain rounded" />
                                </div>
                              ) : (
                                <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                                  {adm.displayName?.charAt(0).toUpperCase() || 'A'}
                                </div>
                              )}
                              <div className="truncate">
                                <p className="font-bold text-neutral-900 dark:text-white flex items-center space-x-1.5 truncate">
                                  <span className="truncate">{adm.displayName}</span>
                                  {(adm.businessName || adm.customBrandName) &&
                                    (adm.businessName || adm.customBrandName) !== adm.displayName && (
                                      <span className="text-[10px] text-neutral-400 font-normal truncate">
                                        ({adm.businessName || adm.customBrandName})
                                      </span>
                                    )}
                                </p>
                                <p className="text-[10px] font-mono text-neutral-400 truncate">Org: {adm.organizationId}</p>
                                {adm.customDomain ? (
                                  <div className="mt-1 flex items-center space-x-1.5 flex-wrap">
                                    <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                      <Globe className="w-2.5 h-2.5 text-indigo-600 dark:text-indigo-400" />
                                      <span>{adm.customDomain}</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        window.open(`/?preview_domain=${encodeURIComponent(adm.customDomain!)}`, '_blank');
                                      }}
                                      title="Open portal preview with this domain branding"
                                      className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-white dark:bg-neutral-800 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 cursor-pointer shadow-2xs"
                                    >
                                      <span>Preview</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDnsGuideModalDomain(adm.customDomain!)}
                                      title="View DNS CNAME Configuration Guide"
                                      className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 cursor-pointer border border-neutral-200 dark:border-neutral-700"
                                    >
                                      <HelpCircle className="w-2.5 h-2.5" />
                                      <span>DNS</span>
                                    </button>
                                  </div>
                                ) : (
                                  <div className="mt-1">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditAdmin(adm)}
                                      className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center space-x-1 cursor-pointer font-medium"
                                    >
                                      <Globe className="w-2.5 h-2.5" />
                                      <span>+ Attach Custom Domain</span>
                                    </button>
                                  </div>
                                )}
                                {adm.contactPhone && (
                                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center space-x-1 mt-0.5 font-mono">
                                    <Phone className="w-2.5 h-2.5 shrink-0" />
                                    <span>Support: {adm.contactPhone}</span>
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Credentials */}
                          <td className="py-3.5 px-4 font-mono text-[11px]">
                            <div className="flex items-center space-x-1.5">
                              <span className="text-amber-700 dark:text-amber-400 font-semibold">{adm.phone || adm.email}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(adm.phone || adm.email);
                                  toast.showSuccess('Copied', 'Login ID copied to clipboard.');
                                }}
                                title="Copy Login ID"
                                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="flex items-center space-x-1.5 text-[10px] text-neutral-400 mt-0.5">
                              <span>Pass: {revealedAdminPassUids[adm.uid] ? (adm.displayPassword || '••••••••') : '••••••••'}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setRevealedAdminPassUids((prev) => ({
                                    ...prev,
                                    [adm.uid]: !prev[adm.uid],
                                  }));
                                }}
                                className="hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                                title="Reveal/Hide Password"
                              >
                                {revealedAdminPassUids[adm.uid] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              {adm.displayPassword && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(adm.displayPassword || '');
                                    toast.showSuccess('Copied', 'Password copied.');
                                  }}
                                  className="hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                                  title="Copy Password"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Plan */}
                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                {adm.subscription?.planName || 'Professional'}
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {adm.canAccessSettingsMetaApi === false ? (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-750" title="Settings & Meta API is hidden from this admin">
                                    <span>⚙️ Meta API: Off</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800" title="Settings & Meta API is accessible to this admin">
                                    <span>⚙️ Meta API: On</span>
                                  </span>
                                )}
                                {adm.canAccessAutomations === false ? (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-750" title="Automations is hidden from this admin">
                                    <span>🤖 Auto: Off</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800" title="Automations is accessible to this admin">
                                    <span>🤖 Auto: On</span>
                                  </span>
                                )}
                                {adm.canWatchWorkspaceLive === false ? (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-750" title="Watch Workspace Live is disabled for this admin">
                                    <span>👁️ Watch: Off</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800" title="Watch Workspace Live is allowed for this admin">
                                    <span>👁️ Watch: On</span>
                                  </span>
                                )}
                                {adm.canAccessInbox === false ? (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-750" title="Inbox is hidden from this admin">
                                    <span>💬 Inbox: Off</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800" title="Inbox is accessible to this admin">
                                    <span>💬 Inbox: On</span>
                                  </span>
                                )}
                                {adm.canAccessDripCampaigns === false ? (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-750" title="Drip Campaigns is hidden from this admin">
                                    <span>⚡ Drip: Off</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800" title="Drip Campaigns is accessible to this admin">
                                    <span>⚡ Drip: On</span>
                                  </span>
                                )}
                                {adm.canAccessWallet === false ? (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-750" title="Prepaid Wallet is hidden from this admin">
                                    <span>💳 Wallet: Off</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200 dark:border-violet-800" title="Prepaid Wallet is accessible to this admin">
                                    <span>💳 Wallet: On</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isSuspended
                                  ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                  : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                            </span>
                          </td>

                          {/* Usage Counters */}
                          <td className="py-3.5 px-4 text-neutral-600 dark:text-neutral-300 text-[11px]">
                            <div className="space-y-1">
                              <button
                                type="button"
                                onClick={() => handleOpenAdminUsers(adm)}
                                className="inline-flex items-center space-x-1.5 px-2 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-neutral-800 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-blue-300 transition-colors font-medium cursor-pointer border border-neutral-200 dark:border-neutral-700 shadow-2xs"
                                title="Click to view all Team Users, Passwords & Direct Watch"
                              >
                                <span>👥</span>
                                <strong>{adm.usersCount || 0}</strong>
                                <span>Users (Max {adm.subscription?.maxUsers || 10})</span>
                                <Eye className="w-3 h-3 text-blue-500" />
                              </button>
                              <p className="text-[10px] text-neutral-500">
                                📱 <strong>{adm.whatsAppCount || 0}</strong> Numbers (Max {adm.subscription?.maxWhatsAppNumbers || 5})
                              </p>
                            </div>
                          </td>

                          {/* Validity */}
                          <td className="py-3.5 px-4 text-[11px]">
                            <p className="font-semibold text-neutral-800 dark:text-neutral-200">
                              {expiresAt ? new Date(expiresAt).toLocaleDateString() : 'Unlimited'}
                            </p>
                            {expiresAt && (
                              <p className={`text-[10px] ${daysRemaining < 7 ? 'text-rose-600 font-bold' : 'text-neutral-400'}`}>
                                {daysRemaining} days remaining
                              </p>
                            )}
                          </td>

                          {/* Master Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              {/* 1. LOGIN AS ADMIN (IMPERSONATION) */}
                              <button
                                type="button"
                                onClick={() => handleImpersonate(adm)}
                                title="Login As Admin (Enter Tenant Dashboard)"
                                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 hover:bg-amber-100 font-bold text-[11px] transition-colors cursor-pointer"
                              >
                                <LogIn className="w-3.5 h-3.5" />
                                <span>Login As Admin</span>
                              </button>

                              {/* 2. VIEW TEAM USERS & PASSWORDS & DIRECT WATCH */}
                              <button
                                type="button"
                                onClick={() => handleOpenAdminUsers(adm)}
                                title={`View ${adm.usersCount || 0} Team Users, ID, Password & Direct Watch`}
                                className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 font-semibold text-[11px] transition-colors cursor-pointer"
                              >
                                <Users className="w-3.5 h-3.5" />
                                <span>Users ({adm.usersCount || 0})</span>
                              </button>

                              {/* 3. Edit / Renew / Reduce Validity */}
                              <button
                                type="button"
                                onClick={() => handleOpenEditAdmin(adm)}
                                title="Edit Admin, Adjust or Reduce Validity"
                                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>

                              {/* 4. Reset Password */}
                              <button
                                type="button"
                                onClick={() => {
                                  setResettingAdmin(adm);
                                  setNewPassInput('');
                                }}
                                title="Reset Admin Password"
                                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                              </button>

                              {/* 5. Suspend / Activate */}
                              <button
                                type="button"
                                onClick={() => handleToggleAdminStatus(adm)}
                                title={isSuspended ? 'Activate Admin' : 'Suspend Admin'}
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  isSuspended
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                }`}
                              >
                                {isSuspended ? <UserCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                              </button>

                              {/* 6. DELETE ADMIN */}
                              <button
                                type="button"
                                onClick={() => setDeletingAdmin(adm)}
                                title="Delete Admin and Workspace Permanently"
                                className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SAAS PLANS & LIMITS */}
      {activeTab === 'plans' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((p) => (
              <div
                key={p.id}
                className="p-5 rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4 shadow-xs flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base text-neutral-900 dark:text-white">{p.name}</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      {p.validityDays} Days
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{p.description}</p>
                  <div className="text-2xl font-bold font-mono text-neutral-900 dark:text-white">
                    {p.currency} {p.price.toLocaleString()}
                    <span className="text-xs font-normal text-neutral-400"> / {p.validityDays}d</span>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500">WhatsApp Numbers:</span>
                      <strong className="font-mono">{p.maxWhatsAppNumbers} Numbers</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500">Max Users Under Admin:</span>
                      <strong className="font-mono">{p.maxUsers} Users</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500">Max Contacts:</span>
                      <strong className="font-mono">{p.maxContacts.toLocaleString()}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500">Broadcast Messages:</span>
                      <strong className="font-mono">{p.maxMessages.toLocaleString()}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
                  <span>Status: <strong className="text-emerald-600">Active</strong></span>
                  <span className="text-amber-600 font-semibold">Configured for SaaS</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: GLOBAL FEATURE FLAGS */}
      {activeTab === 'features' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-5 shadow-xs">
          <div>
            <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center space-x-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <span>Central Feature Management &amp; Release Control</span>
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              When Master Admin toggles a feature here, all eligible Admin tenants and their users immediately receive the update without any manual account modifications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {Object.entries(features).map(([key, isEnabled]) => (
              <div
                key={key}
                className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-neutral-900 dark:text-white uppercase tracking-wider text-[11px]">
                    {key.replace(/_/g, ' ')}
                  </p>
                  <p className="text-[10px] text-neutral-400 mt-0.5">
                    {isEnabled ? 'Enabled across all active Admin tenants' : 'Disabled platform-wide'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleFeature(key)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    isEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {isEnabled ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEM AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center space-x-2">
              <Terminal className="w-5 h-5 text-purple-600" />
              <span>Global Audit &amp; Impersonation Log</span>
            </h3>
            <span className="text-xs text-neutral-400">Real-time platform action tracking</span>
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[10px] uppercase font-semibold text-neutral-400">
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Actor / Role</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Details</th>
                  <th className="py-2.5 px-3">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-[11px] font-mono">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-neutral-400">
                      No audit logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                      <td className="py-2 px-3 text-neutral-400">{new Date(log.timestamp).toLocaleTimeString()}</td>
                      <td className="py-2 px-3 font-semibold text-amber-700 dark:text-amber-400">
                        {log.actorName} ({log.actorRole})
                      </td>
                      <td className="py-2 px-3">
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-neutral-700 dark:text-neutral-300">{log.details}</td>
                      <td className="py-2 px-3 text-neutral-400">{log.ip || 'internal'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: REAL-TIME API HEALTH & OBSERVABILITY */}
      {activeTab === 'health' && <MasterApiHealthDashboard />}

      {/* MODAL: CREATE NEW ADMIN (PROVISIONS 100% FRESH 0-DATA TENANT) */}
      {isCreateAdminOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div className="flex items-center space-x-2 text-amber-600 font-bold text-base">
                <Building className="w-5 h-5" />
                <span>Create New Admin (Fresh 0-Data Tenant)</span>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateAdminOpen(false)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-neutral-500 leading-relaxed">
              New Admin account creates an isolated organization. This admin will log in to a <strong>completely clean, fresh panel with zero pre-existing data</strong>.
            </p>

            <form onSubmit={handleCreateAdmin} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                  Admin Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                  Business / Company Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Apex Marketing Agency"
                  value={newBusinessName}
                  onChange={(e) => setNewBusinessName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
                />
              </div>

              {/* ADMIN WHITE-LABEL BRANDING & DEDICATED DOMAIN */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-purple-50/40 to-amber-50/50 dark:from-indigo-950/40 dark:via-purple-950/20 dark:to-amber-950/30 border border-indigo-200/80 dark:border-indigo-800/60 space-y-3.5">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-indigo-950 dark:text-indigo-200">
                      White-Label Reseller &amp; Custom Domain Setup
                    </h4>
                    <p className="text-[10px] text-indigo-700/80 dark:text-indigo-300">
                      Is admin ka khud ka domain set karein taki unka panel aur unke users ka portal unhi ke domain se open ho.
                    </p>
                  </div>
                </div>

                {/* Custom Subdomain / Domain Input */}
                <div>
                  <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1 flex items-center justify-between text-xs">
                    <span className="flex items-center space-x-1.5">
                      <Globe className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Dedicated Custom Domain / Subdomain</span>
                    </span>
                    <span className="text-[10px] text-neutral-400 font-normal">Optional (Whitelabel)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. portal.apexagency.com or waba.clientdomain.in"
                    value={newCustomDomain}
                    onChange={(e) => setNewCustomDomain(e.target.value.toLowerCase().trim())}
                    className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono text-xs"
                  />
                  <div className="mt-1.5 p-2 rounded-xl bg-white/80 dark:bg-neutral-900/80 border border-indigo-100 dark:border-indigo-900/60 text-[10px] text-neutral-600 dark:text-neutral-300 space-y-1">
                    <div className="font-semibold text-indigo-900 dark:text-indigo-300 flex items-center space-x-1">
                      <span>📌 DNS CNAME Setup Instructions:</span>
                    </div>
                    <p>
                      Admin ko apne DNS provider (GoDaddy / Cloudflare) me ye record add karna hoga:
                    </p>
                    <div className="grid grid-cols-2 gap-2 font-mono bg-neutral-100 dark:bg-neutral-800 p-1.5 rounded-lg text-[10px]">
                      <div>Type: <strong className="text-emerald-600">CNAME</strong></div>
                      <div>Points To: <strong className="text-indigo-600">wabacloud.in</strong></div>
                    </div>
                  </div>
                </div>

                {/* Custom Brand Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1 block text-xs">
                      Custom Brand / Portal Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Apex WABA Platform"
                      value={newCustomBrandName}
                      onChange={(e) => setNewCustomBrandName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1 block text-xs">
                      Support Email (Shown to Users)
                    </label>
                    <input
                      type="email"
                      placeholder="support@apexagency.com"
                      value={newSupportEmail}
                      onChange={(e) => setNewSupportEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-xs"
                    />
                  </div>
                </div>

                {/* PC Logo Upload */}
                <div>
                  <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5 flex items-center justify-between text-xs">
                    <span>Admin Panel Custom Logo (PC Upload)</span>
                    <span className="text-[10px] text-neutral-400 font-normal">PNG, JPG, SVG, WebP</span>
                  </label>

                  {newAdminLogoUrl ? (
                    <div className="flex items-center space-x-3 p-2.5 rounded-xl bg-white dark:bg-neutral-800 border border-amber-200 dark:border-amber-700/60">
                      <div className="w-12 h-12 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center p-1 overflow-hidden shrink-0">
                        <img src={newAdminLogoUrl} alt="Uploaded logo preview" className="w-full h-full object-contain" />
                      </div>
                      <div className="flex-1 truncate">
                        <p className="font-bold text-xs text-neutral-900 dark:text-white flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Logo Uploaded &amp; Ready</span>
                        </p>
                        <p className="text-[10px] text-neutral-500 truncate">Will appear on Login and Sidebar for this Admin and Users</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNewAdminLogoUrl('')}
                        className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-[11px] font-semibold hover:bg-rose-100 transition-colors cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-indigo-300 dark:border-indigo-700/70 hover:border-indigo-500 bg-white/70 dark:bg-neutral-850 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 transition-all cursor-pointer group">
                      <div className="flex items-center space-x-2 text-indigo-700 dark:text-indigo-400">
                        <Upload className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        <span className="font-bold text-xs">Choose Logo Image from PC</span>
                      </div>
                      <span className="text-[10px] text-neutral-400 mt-1">Click to browse your computer files</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleLogoUpload(e.target.files?.[0], 'new')}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Admin Support Contact Phone */}
                <div>
                  <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1 block text-xs">
                    Admin Contact Number (Shown in User&apos;s Panel Support Desk)
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      placeholder="e.g. +91 98765 43210 (Leave empty to use Login Mobile)"
                      value={newAdminContactPhone}
                      onChange={(e) => setNewAdminContactPhone(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono text-xs"
                    />
                  </div>
                  <p className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-1">
                    💡 Yeh contact number aur brand name admin ke sabhi users ke panel me Support Desk &amp; Helpline me dikhega.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                    Login Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 9876543210"
                    value={newAdminPhone}
                    onChange={(e) => setNewAdminPhone(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-neutral-800 font-mono text-xs ${
                      duplicatePhoneAdmin
                        ? 'border-red-500 dark:border-red-500 focus:outline-hidden focus:ring-2 focus:ring-red-500/30'
                        : 'border-neutral-300 dark:border-neutral-700'
                    }`}
                  />
                  {duplicatePhoneAdmin && (
                    <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                      Yeh number pehle se &ldquo;{duplicatePhoneAdmin.businessName || duplicatePhoneAdmin.customBrandName || duplicatePhoneAdmin.displayName}&rdquo; ke paas registered hai. Dusra number dalein.
                    </p>
                  )}
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                    Login Email
                  </label>
                  <input
                    type="email"
                    placeholder="admin@agency.com"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-neutral-800 ${
                      duplicateEmailAdmin
                        ? 'border-red-500 dark:border-red-500 focus:outline-hidden focus:ring-2 focus:ring-red-500/30'
                        : 'border-neutral-300 dark:border-neutral-700'
                    }`}
                  />
                  {duplicateEmailAdmin && (
                    <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                      Yeh email pehle se &ldquo;{duplicateEmailAdmin.businessName || duplicateEmailAdmin.customBrandName || duplicateEmailAdmin.displayName}&rdquo; ke paas registered hai.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                  Initial Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                    Plan
                  </label>
                  <select
                    value={newPlanId}
                    onChange={(e) => {
                      setNewPlanId(e.target.value);
                      if (e.target.value === 'plan_starter') setNewMaxWhatsApp(1);
                      else if (e.target.value === 'plan_pro') setNewMaxWhatsApp(5);
                      else if (e.target.value === 'plan_enterprise') setNewMaxWhatsApp(50);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-semibold"
                  >
                    <option value="plan_starter">Starter (1 Number)</option>
                    <option value="plan_pro">Pro (5 Numbers)</option>
                    <option value="plan_enterprise">Enterprise (50 Numbers)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                    Max WhatsApp Numbers
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newMaxWhatsApp}
                    onChange={(e) => setNewMaxWhatsApp(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs font-bold"
                  />
                  <span className="text-[10px] text-neutral-400 mt-0.5 block">Default: 1 number allowed</span>
                </div>
              </div>

              {/* Manual Validity Days Selection & Live Expiry Preview */}
              <div className="space-y-2 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-700">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300 block text-xs">
                    Admin Plan Validity (Manual Days)
                  </label>
                  <span className="text-[10px] text-neutral-400">Type days or click quick presets</span>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min={1}
                    placeholder="Enter days e.g. 30"
                    value={newValidityDays || ''}
                    onChange={(e) => setNewValidityDays(Math.max(1, Number(e.target.value)))}
                    className="w-28 px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs font-bold"
                  />
                  <div className="flex items-center space-x-1 flex-1 overflow-x-auto">
                    {[15, 30, 60, 90, 180, 365].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setNewValidityDays(d)}
                        className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono font-semibold transition-colors cursor-pointer shrink-0 ${
                          newValidityDays === d
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold'
                            : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Expiry Date Display */}
                {(() => {
                  const d = Number(newValidityDays) || 0;
                  const expDate = new Date(Date.now() + d * 86400000);
                  return (
                    <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>
                          Live Expiry Date: <strong className="text-neutral-900 dark:text-white font-bold">{expDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</strong>
                        </span>
                      </div>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-200/60 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300 font-bold">
                        {d} Days from Today
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* Settings & Meta Cloud API Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      newCanAccessSettings
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Settings &amp; Meta Cloud API Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Admin ko panel me &ldquo;Settings &amp; Meta Cloud API&rdquo; ka option dena hai ya nahi
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCanAccessSettings}
                      onChange={(e) => setNewCanAccessSettings(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  newCanAccessSettings
                    ? 'bg-emerald-100/70 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {newCanAccessSettings
                      ? '✅ Ha, option show hoga (Admin can configure Meta credentials & Settings).'
                      : '🚫 Nahi, option hide rahega (Admin cannot see or access Settings & Meta API).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {newCanAccessSettings ? 'Allowed' : 'Not Allowed'}
                  </span>
                </div>
              </div>

              {/* Bot & Automations Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      newCanAccessAutomations
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Bot &amp; Automations Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Admin ko panel me &ldquo;Automations&rdquo; (Keyword Bot, Flow Rules) ka option dena hai ya nahi
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCanAccessAutomations}
                      onChange={(e) => setNewCanAccessAutomations(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  newCanAccessAutomations
                    ? 'bg-purple-100/70 text-purple-900 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {newCanAccessAutomations
                      ? '✅ Ha, option show hoga (Admin can create bots, trigger keywords & automations).'
                      : '🚫 Nahi, option hide rahega (Admin cannot see or access Automations tab).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {newCanAccessAutomations ? 'Allowed' : 'Not Allowed'}
                  </span>
                </div>
              </div>

              {/* 1. Watch Workspace Live Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      newCanWatchWorkspaceLive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Radio className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Watch Workspace Live Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Admin ko &ldquo;Team &amp; User Management&rdquo; me users ka live workspace watch/login karne ka option allow ho ya hide rahe
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCanWatchWorkspaceLive}
                      onChange={(e) => setNewCanWatchWorkspaceLive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  newCanWatchWorkspaceLive
                    ? 'bg-blue-100/70 text-blue-900 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {newCanWatchWorkspaceLive
                      ? '✅ Ha, option show hoga (Admin can watch & inspect team member portals live).'
                      : '🚫 Nahi, option hide/disabled rahega (Admin cannot watch team member workspaces).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {newCanWatchWorkspaceLive ? 'Allowed' : 'Not Allowed'}
                  </span>
                </div>
              </div>

              {/* 2. Inbox (Live Chat) Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      newCanAccessInbox
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Inbox (Live Chat) Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Admin ko panel me &ldquo;Inbox&rdquo; (Live WhatsApp 2-way chat) ka option show ho ya hide rahe
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCanAccessInbox}
                      onChange={(e) => setNewCanAccessInbox(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-teal-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  newCanAccessInbox
                    ? 'bg-teal-100/70 text-teal-900 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {newCanAccessInbox
                      ? '✅ Ha, option show hoga (Admin sees Inbox and can chat with WhatsApp leads).'
                      : '🚫 Nahi, option hide rahega (Admin cannot see or access Inbox tab).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {newCanAccessInbox ? 'Allowed' : 'Not Allowed'}
                  </span>
                </div>
              </div>

              {/* 3. Drip Campaign Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      newCanAccessDripCampaigns
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Workflow className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Drip Campaign Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Admin ko panel me &ldquo;Drip Campaigns&rdquo; (Sequenced Automated workflows) ka option dena hai ya nahi
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCanAccessDripCampaigns}
                      onChange={(e) => setNewCanAccessDripCampaigns(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-amber-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  newCanAccessDripCampaigns
                    ? 'bg-amber-100/70 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {newCanAccessDripCampaigns
                      ? '✅ Ha, option show hoga (Admin can create & launch sequenced drip campaigns).'
                      : '🚫 Nahi, option hide rahega (Admin cannot see or access Drip Campaigns).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {newCanAccessDripCampaigns ? 'Allowed' : 'Not Allowed'}
                  </span>
                </div>
              </div>

              {/* 4. Prepaid Wallet & Live Balance Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      newCanAccessWallet
                        ? 'bg-violet-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Prepaid Wallet &amp; Live Balance Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Admin ko &ldquo;Prepaid Wallet &amp; Balance&rdquo; tracker ka menu allow karna hai ya hide rakhna hai
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCanAccessWallet}
                      onChange={(e) => setNewCanAccessWallet(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-violet-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  newCanAccessWallet
                    ? 'bg-violet-100/70 text-violet-900 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200 dark:border-violet-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {newCanAccessWallet
                      ? '✅ Ha, option show hoga (Admin & their users can track balance & recharge).'
                      : '🚫 Nahi, option hide rahega (Admin cannot see or access Prepaid Wallet).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {newCanAccessWallet ? 'Allowed' : 'Not Allowed'}
                  </span>
                </div>
              </div>

              {/* 5. Campaign Leads & CRM Retargeting Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      newCanAccessCrmLeads
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Campaign Leads &amp; CRM Retargeting Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Admin ko &ldquo;Campaign Leads &amp; CRM&rdquo; (Replies, Button Clicks tracking &amp; 1-Click Re-broadcast) allow karna hai ya hide rakhna hai
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCanAccessCrmLeads}
                      onChange={(e) => setNewCanAccessCrmLeads(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  newCanAccessCrmLeads
                    ? 'bg-indigo-100/70 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {newCanAccessCrmLeads
                      ? '✅ Ha, option show hoga (Admin sees Campaign Leads & CRM in sidebar).'
                      : '🚫 Nahi, option hide rahega (Admin cannot see or access Campaign Leads & CRM).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {newCanAccessCrmLeads ? 'Allowed' : 'Not Allowed'}
                  </span>
                </div>
              </div>

              {/* 6. Voice AI & External WhatsApp API Permission Control (Opt-In) */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      newCanAccessVoiceAiApi
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Webhook className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Voice AI &amp; External WhatsApp API Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Tick karein to Admin ko sidebar me &ldquo;Voice AI &amp; API&rdquo; (Users &amp; Team ke upar) show hoga aur wo apna AI Calling Template Trigger setup kar sakega
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCanAccessVoiceAiApi}
                      onChange={(e) => setNewCanAccessVoiceAiApi(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  newCanAccessVoiceAiApi
                    ? 'bg-emerald-100/70 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-neutral-200/70 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700'
                }`}>
                  <span className="font-medium">
                    {newCanAccessVoiceAiApi
                      ? 'Enabled: Admin sees Voice AI & API above Users & Team and can configure Template Triggers.'
                      : 'Disabled (Default): Voice AI & API menu stays hidden until Master Admin ticks this box.'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {newCanAccessVoiceAiApi ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCreateAdminOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAdmin || Boolean(duplicatePhoneAdmin) || Boolean(duplicateEmailAdmin)}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer flex items-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creatingAdmin ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  <span>Provision New Admin</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUCCESS MODAL: CREATED ADMIN CREDENTIALS & INSTANT LOGIN */}
      {createdAdminSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 font-bold text-base">
                <CheckCircle2 className="w-5 h-5" />
                <span>Admin Created Successfully!</span>
              </div>
              <button
                type="button"
                onClick={() => setCreatedAdminSuccess(null)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-xs space-y-2.5">
              <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                Aapka Naya Admin Ready Hai! Yeh Admin credentials use karke login kar sakte hain:
              </p>

              <div className="space-y-1.5 font-mono text-[11px] bg-white dark:bg-neutral-900 p-3 rounded-xl border border-emerald-200/50 dark:border-emerald-800/50">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Admin Name:</span>
                  <span className="font-bold text-neutral-900 dark:text-white">{createdAdminSuccess.name}</span>
                </div>
                {createdAdminSuccess.phone && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Mobile (User ID):</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{createdAdminSuccess.phone}</span>
                  </div>
                )}
                {createdAdminSuccess.email && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Email:</span>
                    <span className="font-bold text-neutral-900 dark:text-white truncate max-w-[200px]">{createdAdminSuccess.email}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-neutral-500">Password:</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{createdAdminSuccess.password}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Plan Validity:</span>
                  <span className="font-bold text-neutral-800 dark:text-neutral-200">{createdAdminSuccess.validityDays} Days</span>
                </div>
                {createdAdminSuccess.contactPhone && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Support Phone:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{createdAdminSuccess.contactPhone}</span>
                  </div>
                )}
                {createdAdminSuccess.logoUrl && (
                  <div className="flex justify-between items-center pt-1">
                    <span className="text-neutral-500">Custom Logo:</span>
                    <div className="w-6 h-6 rounded bg-neutral-100 dark:bg-neutral-800 p-0.5 border border-neutral-300 dark:border-neutral-700 flex items-center justify-center">
                      <img src={createdAdminSuccess.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = `CloudWABA Admin Login Credentials:\nName: ${createdAdminSuccess.name}\nMobile / Username: ${createdAdminSuccess.phone || createdAdminSuccess.email}\nPassword: ${createdAdminSuccess.password}\nLogin Portal: ${window.location.origin}`;
                    navigator.clipboard.writeText(text);
                    setCopiedSuccessCredentials(true);
                    toast.showSuccess('Copied!', 'Admin credentials copied to clipboard.');
                    setTimeout(() => setCopiedSuccessCredentials(false), 2500);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-semibold text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs"
                >
                  {copiedSuccessCredentials ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-neutral-500" />
                      <span>Copy Credentials</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (createdAdminSuccess.uid) {
                      impersonateAdmin(createdAdminSuccess.uid);
                      setCreatedAdminSuccess(null);
                    }
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login / Test Now</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setCreatedAdminSuccess(null)}
                className="w-full py-2 px-3 rounded-xl text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 text-xs font-medium cursor-pointer"
              >
                Close &amp; Return to List
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT ADMIN / RENEW PLAN */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="sticky -top-6 -mt-6 pt-6 bg-white dark:bg-neutral-900 z-20 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div className="flex items-center space-x-2 text-neutral-900 dark:text-white font-bold text-base">
                <Edit className="w-5 h-5 text-amber-600" />
                <span>Edit Admin: {editingAdmin.displayName}</span>
              </div>
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditAdmin} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                  Admin / Workspace Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. WABACLOUD"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold"
                />
                <p className="text-[10px] text-neutral-400 mt-0.5">
                  Yeh naam bahar table list me dikhega.
                </p>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                  Account Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-semibold"
                >
                  <option value="active">Active (Normal Access)</option>
                  <option value="suspended">Suspended (Blocked Access)</option>
                </select>
              </div>

              {/* ADMIN WHITE-LABEL BRANDING & DEDICATED DOMAIN */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-purple-50/40 to-amber-50/50 dark:from-indigo-950/40 dark:via-purple-950/20 dark:to-amber-950/30 border border-indigo-200/80 dark:border-indigo-800/60 space-y-3.5">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-indigo-950 dark:text-indigo-200">
                      White-Label Reseller &amp; Custom Domain Management
                    </h4>
                    <p className="text-[10px] text-indigo-700/80 dark:text-indigo-300">
                      Dedicated domain, custom branding and DNS CNAME verification.
                    </p>
                  </div>
                </div>

                {/* Custom Subdomain / Domain Input & Live CNAME Verify */}
                <div>
                  <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1 flex items-center justify-between text-xs">
                    <span className="flex items-center space-x-1.5">
                      <Globe className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Dedicated Custom Domain</span>
                    </span>
                    <span className="text-[10px] text-neutral-400 font-normal">e.g. portal.clientdomain.com</span>
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      placeholder="e.g. portal.apexagency.com"
                      value={editCustomDomain}
                      onChange={(e) => setEditCustomDomain(e.target.value.toLowerCase().trim())}
                      className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={verifyingDns || !editCustomDomain.trim()}
                      onClick={() => handleVerifyDns(editCustomDomain)}
                      className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs shrink-0 cursor-pointer flex items-center space-x-1.5 shadow-2xs"
                    >
                      {verifyingDns ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Checking...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Verify CNAME</span>
                        </>
                      )}
                    </button>
                    {editCustomDomain.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          window.open(`/?preview_domain=${encodeURIComponent(editCustomDomain.trim())}`, '_blank');
                        }}
                        title="Preview Portal with this domain branding"
                        className="px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-semibold hover:bg-neutral-50 dark:hover:bg-neutral-750 shrink-0 cursor-pointer flex items-center space-x-1"
                      >
                        <ExternalLink className="w-3 h-3 text-indigo-500" />
                        <span>Preview</span>
                      </button>
                    )}
                  </div>

                  {/* DNS Verification Status Feedback */}
                  {dnsVerifyResult && (
                    <div className={`mt-2 p-2.5 rounded-xl text-xs flex items-start space-x-2 border ${
                      dnsVerifyResult.verified
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                    }`}>
                      {dnsVerifyResult.verified ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 text-[11px] leading-relaxed">
                        <p className="font-bold">
                          {dnsVerifyResult.verified
                            ? '✅ CNAME DNS Record Successfully Verified!'
                            : '⏳ CNAME DNS Record Pending or Inactive'}
                        </p>
                        <p className="mt-0.5 text-neutral-600 dark:text-neutral-300">
                          {dnsVerifyResult.message}
                        </p>
                        {!dnsVerifyResult.verified && (
                          <div className="mt-1 font-mono text-[10px] bg-white/70 dark:bg-neutral-900/70 p-1.5 rounded-lg border border-amber-300 dark:border-amber-700">
                            Host: <strong className="text-neutral-900 dark:text-white">{editCustomDomain.split('.')[0]}</strong> &bull; Points to: <strong className="text-indigo-600">wabacloud.in</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Custom Brand Name & Support Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1 block text-xs">
                      Custom Brand / Portal Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Apex Marketing Agency"
                      value={editCustomBrandName}
                      onChange={(e) => setEditCustomBrandName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1 block text-xs">
                      Support Email (Shown to Users)
                    </label>
                    <input
                      type="email"
                      placeholder="support@apexagency.com"
                      value={editSupportEmail}
                      onChange={(e) => setEditSupportEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-xs"
                    />
                  </div>
                </div>

                {/* PC Logo Upload */}
                <div>
                  <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5 flex items-center justify-between text-xs">
                    <span>Admin Panel Logo (Upload from PC)</span>
                    <span className="text-[10px] text-neutral-400 font-normal">PNG, JPG, SVG, WebP</span>
                  </label>

                  {editAdminLogoUrl ? (
                    <div className="flex items-center space-x-3 p-2.5 rounded-xl bg-white dark:bg-neutral-800 border border-amber-200 dark:border-amber-700/60">
                      <div className="w-12 h-12 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center p-1 overflow-hidden shrink-0">
                        <img src={editAdminLogoUrl} alt="Logo preview" className="w-full h-full object-contain" />
                      </div>
                      <div className="flex-1 truncate">
                        <p className="font-bold text-xs text-neutral-900 dark:text-white flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Active Logo Configured</span>
                        </p>
                        <p className="text-[10px] text-neutral-500 truncate">Shows on user sidebar header &amp; login portal</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditAdminLogoUrl('')}
                        className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-[11px] font-semibold hover:bg-rose-100 transition-colors cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-amber-300 dark:border-amber-700/70 hover:border-amber-500 bg-white/70 dark:bg-neutral-850 hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-all cursor-pointer group">
                      <div className="flex items-center space-x-2 text-amber-700 dark:text-amber-400">
                        <Upload className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        <span className="font-bold text-xs">Upload New Logo from PC</span>
                      </div>
                      <span className="text-[10px] text-neutral-400 mt-1">Click to select new image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleLogoUpload(e.target.files?.[0], 'edit')}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Admin Support Contact Phone */}
                <div>
                  <label className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1 block text-xs">
                    Admin Support / Contact Number (Shown to Users)
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      placeholder="e.g. +91 98765 43210"
                      value={editAdminContactPhone}
                      onChange={(e) => setEditAdminContactPhone(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono text-xs"
                    />
                  </div>
                  <p className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-1">
                    💡 This contact number displays in the Support Desk of this admin&apos;s users.
                  </p>
                </div>
              </div>

              {/* VALIDITY MANAGEMENT: EXTEND, REDUCE OR SET EXACT DATE */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-700">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-neutral-800 dark:text-neutral-200 block text-xs">
                    Subscription Validity &amp; Expiry
                  </label>
                  <span className="text-[10px] text-neutral-400">Extend, reduce (kam karein) or set date</span>
                </div>

                {/* Mode Selector Tabs */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-200/70 dark:bg-neutral-800 rounded-xl text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setValidityMode('adjust_days')}
                    className={`py-1.5 px-2 rounded-lg transition-all text-center cursor-pointer ${
                      validityMode === 'adjust_days'
                        ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs font-bold'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
                    }`}
                  >
                    ➕ / ➖ Add / Reduce
                  </button>
                  <button
                    type="button"
                    onClick={() => setValidityMode('set_exact_days')}
                    className={`py-1.5 px-2 rounded-lg transition-all text-center cursor-pointer ${
                      validityMode === 'set_exact_days'
                        ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs font-bold'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
                    }`}
                  >
                    🔢 Set Total Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setValidityMode('pick_date')}
                    className={`py-1.5 px-2 rounded-lg transition-all text-center cursor-pointer ${
                      validityMode === 'pick_date'
                        ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs font-bold'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
                    }`}
                  >
                    📅 Pick Date
                  </button>
                </div>

                {/* MODE 1: ADJUST (EXTEND OR REDUCE) */}
                {validityMode === 'adjust_days' && (
                  <div className="space-y-2.5">
                    {/* Add vs Reduce Toggle */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAdjustType('add')}
                        className={`py-2 px-3 rounded-xl border flex items-center justify-center space-x-1.5 text-xs font-bold transition-all cursor-pointer ${
                          adjustType === 'add'
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 shadow-xs'
                            : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5 text-emerald-600" />
                        <span>➕ Extend Validity</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAdjustType('reduce')}
                        className={`py-2 px-3 rounded-xl border flex items-center justify-center space-x-1.5 text-xs font-bold transition-all cursor-pointer ${
                          adjustType === 'reduce'
                            ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 shadow-xs'
                            : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100'
                        }`}
                      >
                        <Minus className="w-3.5 h-3.5 text-rose-600" />
                        <span>➖ Reduce Validity</span>
                      </button>
                    </div>

                    {/* Number input & quick presets */}
                    <div className="space-y-1.5">
                      <div className="flex items-center space-x-2">
                        <div className="relative">
                          <input
                            type="number"
                            min={1}
                            placeholder="Enter days"
                            value={editDaysToAdd || ''}
                            onChange={(e) => setEditDaysToAdd(Math.max(1, Number(e.target.value)))}
                            className={`w-32 px-3 py-1.5 rounded-xl border bg-white dark:bg-neutral-800 font-mono text-xs font-bold ${
                              adjustType === 'reduce'
                                ? 'border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                                : 'border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                            }`}
                          />
                          <span className="absolute right-2.5 top-1.5 text-[10px] text-neutral-400 font-semibold">
                            days
                          </span>
                        </div>

                        <div className="flex items-center space-x-1 flex-1 overflow-x-auto pb-0.5">
                          {[7, 15, 30, 60, 90, 180].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setEditDaysToAdd(d)}
                              className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono font-semibold transition-colors cursor-pointer shrink-0 ${
                                editDaysToAdd === d
                                  ? adjustType === 'reduce'
                                    ? 'border-rose-500 bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200 font-bold'
                                    : 'border-emerald-500 bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 font-bold'
                                  : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                              }`}
                            >
                              {adjustType === 'reduce' ? `-${d}d` : `+${d}d`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE 2: SET EXACT TOTAL DAYS */}
                {validityMode === 'set_exact_days' && (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          placeholder="e.g. 15"
                          value={directDaysInput}
                          onChange={(e) => setDirectDaysInput(Math.max(0, Number(e.target.value)))}
                          className="w-32 px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs font-bold"
                        />
                        <span className="absolute right-2.5 top-1.5 text-[10px] text-neutral-400 font-semibold">
                          days
                        </span>
                      </div>
                      <span className="text-[11px] text-neutral-500">Total days from today</span>
                    </div>

                    <div className="flex items-center space-x-1 flex-wrap gap-1">
                      {[0, 5, 7, 15, 30, 45, 60, 90, 365].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDirectDaysInput(d)}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                            directDaysInput === d
                              ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-bold'
                              : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          {d === 0 ? '0d (Expire)' : `${d}d`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* MODE 3: PICK EXACT EXPIRY DATE */}
                {validityMode === 'pick_date' && (
                  <div className="space-y-2">
                    <div>
                      <input
                        type="date"
                        value={customDateInput}
                        onChange={(e) => setCustomDateInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs font-semibold"
                      />
                    </div>
                    <div className="flex items-center space-x-1 flex-wrap gap-1">
                      {[
                        { label: 'Today', days: 0 },
                        { label: '+7d', days: 7 },
                        { label: '+15d', days: 15 },
                        { label: '+30d', days: 30 },
                        { label: '+90d', days: 90 },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            const d = new Date(Date.now() + item.days * 86400000);
                            setCustomDateInput(d.toISOString().split('T')[0]);
                          }}
                          className="px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-[11px] font-mono font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* LIVE CALCULATED PREVIEW BOX */}
                {(() => {
                  const currentExpiryMs = editingAdmin.subscription?.expiresAt
                    ? new Date(editingAdmin.subscription.expiresAt).getTime()
                    : Date.now();
                  const currentRemaining = editingAdmin.subscription?.expiresAt
                    ? Math.ceil((new Date(editingAdmin.subscription.expiresAt).getTime() - Date.now()) / 86400000)
                    : 0;

                  let targetTime = Date.now();
                  if (validityMode === 'pick_date') {
                    targetTime = customDateInput ? new Date(`${customDateInput}T23:59:59`).getTime() : currentExpiryMs;
                  } else if (validityMode === 'set_exact_days') {
                    targetTime = Date.now() + Math.max(0, Number(directDaysInput) || 0) * 86400000;
                  } else {
                    // adjust_days
                    const deltaDays =
                      adjustType === 'reduce'
                        ? -Math.abs(Number(editDaysToAdd) || 0)
                        : Math.abs(Number(editDaysToAdd) || 0);
                    const base = adjustType === 'add' ? Math.max(Date.now(), currentExpiryMs) : currentExpiryMs;
                    targetTime = base + deltaDays * 86400000;
                  }

                  const targetDate = new Date(targetTime);
                  const totalRemainingDays = Math.ceil((targetTime - Date.now()) / 86400000);
                  const isExpired = totalRemainingDays <= 0;

                  return (
                    <div
                      className={`p-2.5 rounded-xl border text-[11px] space-y-1.5 transition-colors ${
                        validityMode === 'adjust_days' && adjustType === 'reduce'
                          ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
                          : isExpired
                          ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
                          : 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5">
                          <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>
                            New Expiry Date:{' '}
                            <strong className="text-neutral-900 dark:text-white font-bold">
                              {targetDate.toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </strong>
                          </span>
                        </div>
                        <span
                          className={`font-mono text-[10px] px-2 py-0.5 rounded font-bold ${
                            isExpired
                              ? 'bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-100'
                              : 'bg-amber-200/70 dark:bg-amber-900 text-amber-900 dark:text-amber-200'
                          }`}
                        >
                          {isExpired ? '0d (EXPIRED)' : `${totalRemainingDays} Days Remaining`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400 pt-0.5 border-t border-neutral-200/50 dark:border-neutral-700/50">
                        <span>
                          Current:{' '}
                          {editingAdmin.subscription?.expiresAt
                            ? new Date(editingAdmin.subscription.expiresAt).toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : 'None'}{' '}
                          ({currentRemaining}d remaining)
                        </span>
                        <span className="font-semibold">
                          {validityMode === 'adjust_days' && adjustType === 'reduce' && (
                            <span className="text-rose-600 dark:text-rose-400 font-bold">
                              🔻 Reducing by {editDaysToAdd} days
                            </span>
                          )}
                          {validityMode === 'adjust_days' && adjustType === 'add' && (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                              🟢 Adding +{editDaysToAdd} days
                            </span>
                          )}
                          {validityMode === 'set_exact_days' && (
                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                              🎯 Setting {directDaysInput} days
                            </span>
                          )}
                          {validityMode === 'pick_date' && (
                            <span className="text-blue-600 dark:text-blue-400 font-bold">
                              📅 Direct date
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                    Max WhatsApp Numbers
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editMaxWhatsApp}
                    onChange={(e) => setEditMaxWhatsApp(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                    Max Users
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editMaxUsers}
                    onChange={(e) => setEditMaxUsers(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs"
                  />
                </div>
              </div>

              {/* Settings & Meta Cloud API Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      editCanAccessSettings
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Settings &amp; Meta Cloud API Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Is admin ko Settings &amp; Meta Cloud API ka option show ho ya hide rahe
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCanAccessSettings}
                      onChange={(e) => setEditCanAccessSettings(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  editCanAccessSettings
                    ? 'bg-emerald-100/70 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {editCanAccessSettings
                      ? '✅ Permission Allowed (Admin sees Settings & Meta Cloud API in sidebar).'
                      : '🚫 Permission Denied (Admin will NOT see Settings & Meta Cloud API).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {editCanAccessSettings ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              {/* Bot & Automations Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      editCanAccessAutomations
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Bot &amp; Automations Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Is admin ko &ldquo;Automations&rdquo; (Bot &amp; Rules) ka option show ho ya hide rahe
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCanAccessAutomations}
                      onChange={(e) => setEditCanAccessAutomations(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  editCanAccessAutomations
                    ? 'bg-purple-100/70 text-purple-900 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {editCanAccessAutomations
                      ? '✅ Permission Allowed (Admin sees Automations in sidebar).'
                      : '🚫 Permission Denied (Admin will NOT see Automations).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {editCanAccessAutomations ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              {/* 1. Watch Workspace Live Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      editCanWatchWorkspaceLive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Radio className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Watch Workspace Live Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Is admin ko &ldquo;Team &amp; User Management&rdquo; me users ka live workspace watch/login karne ka option allow ho ya hide rahe
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCanWatchWorkspaceLive}
                      onChange={(e) => setEditCanWatchWorkspaceLive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  editCanWatchWorkspaceLive
                    ? 'bg-blue-100/70 text-blue-900 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {editCanWatchWorkspaceLive
                      ? '✅ Permission Allowed (Admin sees & can watch team user workspaces live).'
                      : '🚫 Permission Denied (Admin cannot watch or login to team member workspaces).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {editCanWatchWorkspaceLive ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              {/* 2. Inbox (Live Chat) Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      editCanAccessInbox
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Inbox (Live Chat) Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Is admin ko panel me &ldquo;Inbox&rdquo; (Live WhatsApp 2-way chat) ka option show ho ya hide rahe
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCanAccessInbox}
                      onChange={(e) => setEditCanAccessInbox(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-teal-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  editCanAccessInbox
                    ? 'bg-teal-100/70 text-teal-900 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {editCanAccessInbox
                      ? '✅ Permission Allowed (Admin sees Inbox in sidebar).'
                      : '🚫 Permission Denied (Admin will NOT see Inbox).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {editCanAccessInbox ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              {/* 3. Drip Campaign Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      editCanAccessDripCampaigns
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Workflow className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Drip Campaign Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Is admin ko &ldquo;Drip Campaigns&rdquo; (Automated sequenced campaigns) ka option dena hai ya nahi
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCanAccessDripCampaigns}
                      onChange={(e) => setEditCanAccessDripCampaigns(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-amber-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  editCanAccessDripCampaigns
                    ? 'bg-amber-100/70 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {editCanAccessDripCampaigns
                      ? '✅ Permission Allowed (Admin sees Drip Campaigns in sidebar).'
                      : '🚫 Permission Denied (Admin will NOT see Drip Campaigns).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {editCanAccessDripCampaigns ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              {/* 4. Prepaid Wallet & Live Balance Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      editCanAccessWallet
                        ? 'bg-violet-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Prepaid Wallet &amp; Live Balance Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Is admin ko &ldquo;Prepaid Wallet &amp; Balance&rdquo; tracker ka menu allow karna hai ya hide rakhna hai
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCanAccessWallet}
                      onChange={(e) => setEditCanAccessWallet(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-violet-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  editCanAccessWallet
                    ? 'bg-violet-100/70 text-violet-900 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200 dark:border-violet-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {editCanAccessWallet
                      ? '✅ Permission Allowed (Admin sees Prepaid Wallet in sidebar).'
                      : '🚫 Permission Denied (Admin will NOT see Prepaid Wallet).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {editCanAccessWallet ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              {/* 5. Campaign Leads & CRM Retargeting Permission Control */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      editCanAccessCrmLeads
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Campaign Leads &amp; CRM Retargeting Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Is admin ko &ldquo;Campaign Leads &amp; CRM&rdquo; (Replies, Button Clicks tracking &amp; 1-Click Re-broadcast) ka option dena hai ya nahi
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCanAccessCrmLeads}
                      onChange={(e) => setEditCanAccessCrmLeads(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  editCanAccessCrmLeads
                    ? 'bg-indigo-100/70 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                    : 'bg-rose-100/70 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}>
                  <span className="font-medium">
                    {editCanAccessCrmLeads
                      ? '✅ Permission Allowed (Admin sees Campaign Leads & CRM in sidebar).'
                      : '🚫 Permission Denied (Admin will NOT see Campaign Leads & CRM).'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {editCanAccessCrmLeads ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              {/* 6. Voice AI & External WhatsApp API Permission Control (Opt-In) */}
              <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      editCanAccessVoiceAiApi
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}>
                      <Webhook className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">
                        Voice AI &amp; External WhatsApp API Permission
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Is admin ko &ldquo;Voice AI &amp; API&rdquo; (Users &amp; Team ke upar) allow karna hai ya hide rakhna hai
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCanAccessVoiceAiApi}
                      onChange={(e) => setEditCanAccessVoiceAiApi(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-hidden rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                  editCanAccessVoiceAiApi
                    ? 'bg-emerald-100/70 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-neutral-200/70 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700'
                }`}>
                  <span className="font-medium">
                    {editCanAccessVoiceAiApi
                      ? 'Permission Allowed: Admin sees Voice AI & API above Users & Team.'
                      : 'Permission Off: Voice AI & API option is hidden for this Admin.'}
                  </span>
                  <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-white/70 dark:bg-black/30">
                    {editCanAccessVoiceAiApi ? 'Allowed' : 'Hidden'}
                  </span>
                </div>
              </div>

              <div className="sticky -bottom-6 -mb-6 pb-6 pt-3 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800 flex justify-end space-x-2 z-20">
                <button
                  type="button"
                  onClick={() => setEditingAdmin(null)}
                  className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer flex items-center space-x-1.5"
                >
                  {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RESET PASSWORD */}
      {resettingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-sm shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div className="flex items-center space-x-2 text-neutral-900 dark:text-white font-bold text-base">
                <KeyRound className="w-5 h-5 text-amber-600" />
                <span>Reset Admin Password</span>
              </div>
              <button
                type="button"
                onClick={() => setResettingAdmin(null)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-neutral-500">
              Set a new secure password for <strong>{resettingAdmin.displayName}</strong>. Password will be securely hashed with salt.
            </p>

            <form onSubmit={handleResetPassword} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                  New Password
                </label>
                <input
                  type="text"
                  required
                  placeholder="Min 6 characters"
                  value={newPassInput}
                  onChange={(e) => setNewPassInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs"
                />
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setResettingAdmin(null)}
                  className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPass}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  {savingPass ? 'Resetting...' : 'Save New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 1: DELETE ADMIN CONFIRMATION */}
      {deletingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600 dark:text-rose-400">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-base text-neutral-900 dark:text-white">Delete Admin &amp; Workspace</h3>
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">Permanent Removal</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs space-y-2 text-rose-800 dark:text-rose-200">
              <p className="font-semibold text-rose-900 dark:text-rose-100">
                Are you sure you want to permanently delete this Admin?
              </p>
              <div className="p-3 rounded-xl bg-white/90 dark:bg-neutral-900/90 border border-rose-200 dark:border-rose-800 space-y-1 font-mono text-[11px] text-neutral-800 dark:text-neutral-200">
                <div><strong>Admin Name:</strong> {deletingAdmin.displayName}</div>
                <div><strong>Login ID / Phone:</strong> {deletingAdmin.phone || deletingAdmin.uid}</div>
                <div><strong>Email:</strong> {deletingAdmin.email}</div>
                <div><strong>Org ID:</strong> {deletingAdmin.organizationId}</div>
                <div><strong>Team Users Count:</strong> {deletingAdmin.usersCount || 0} Users</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-[11px] text-amber-900 dark:text-amber-200 flex items-start space-x-2">
                <span className="text-sm">💡</span>
                <div>
                  <strong>Tip: Data Safe Rakhna Chahte Hain?</strong>
                  <p className="text-amber-800 dark:text-amber-300 mt-0.5">
                    Agar aap chahte hain ki Admin ka access block ho jaye lekin contacts/data storage me safe rahe, to delete mat kijiye, balki <strong>Suspend</strong> kijiye.
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-rose-700 dark:text-rose-300 font-semibold">
                ⚠️ Permanent Delete par click karne par Admin, unke sabhi users aur unka data storage se hamesha ke liye wipe ho jayega!
              </p>
            </div>

            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={isDeletingAdmin}
                onClick={() => {
                  handleToggleAdminStatus(deletingAdmin);
                  setDeletingAdmin(null);
                }}
                className="px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 font-bold text-xs hover:bg-amber-100 transition-colors cursor-pointer flex items-center space-x-1.5"
                title="Admin ko block karein par data storage me safe rakhein"
              >
                <Ban className="w-3.5 h-3.5 text-amber-600" />
                <span>🚫 Suspend Instead (Keep Data)</span>
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={isDeletingAdmin}
                  onClick={() => setDeletingAdmin(null)}
                  className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingAdmin}
                  onClick={handleDeleteAdminConfirm}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer flex items-center space-x-1.5"
                >
                  {isDeletingAdmin ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Yes, Delete Permanently</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW TEAM USERS UNDER ADMIN, ID, PASSWORD & DIRECT WATCH */}
      {viewingAdminUsers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-3xl shadow-2xl p-5 sm:p-6 space-y-4 my-auto max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                      Team Users under {viewingAdminUsers.displayName}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                      {adminUsersList.length} Users Found
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    Org: <span className="font-mono">{viewingAdminUsers.organizationId}</span> • View Login ID, Passwords &amp; Direct Watch
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingAdminUsers(null)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 shrink-0 text-xs">
              <div className="flex items-center space-x-2 text-neutral-600 dark:text-neutral-300">
                <span>🔑 <strong>ID &amp; Password:</strong> Click eye icon to reveal or copy password.</span>
              </div>
              <button
                type="button"
                onClick={() => handleImpersonate(viewingAdminUsers)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                title="Login as Admin to create new team users or configure workspace"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login As Admin (Enter Workspace)</span>
              </button>
            </div>

            {/* Content Body: Scrollable */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {loadingAdminUsers ? (
                <div className="py-12 text-center space-y-2">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
                  <p className="text-xs text-neutral-500">Loading team users for this tenant...</p>
                </div>
              ) : adminUsersList.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-3 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700">
                  <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto text-neutral-400">
                    <Users className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-sm text-neutral-800 dark:text-neutral-200">No Team Users Created Yet</h4>
                  <p className="text-xs text-neutral-500 max-w-md mx-auto">
                    This admin ({viewingAdminUsers.displayName}) has not added any sub-users yet. You can login as this admin to add team users for them.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleImpersonate(viewingAdminUsers)}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login As {viewingAdminUsers.displayName} &amp; Add Users</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {adminUsersList.map((user: any, index: number) => {
                    const isRevealed = revealUserPasswordId === user.uid;
                    const loginId = user.phone || user.email || user.uid;
                    const passwordVal = user.displayPassword || '(Password Protected)';
                    const isSuspended = user.subscription?.status === 'suspended';
                    const expiresAt = user.subscription?.expiresAt;
                    const daysRemaining = expiresAt
                      ? Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                      : null;

                    return (
                      <div
                        key={user.uid || index}
                        className="p-4 rounded-2xl bg-white dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 shadow-xs space-y-3 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                      >
                        {/* Top row: Name, Designation, Status */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center space-x-2.5">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                              {(user.displayName || user.name || 'U').substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <h4 className="font-bold text-sm text-neutral-900 dark:text-white">
                                  {user.displayName || user.name || 'Unnamed User'}
                                </h4>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300">
                                  {user.subscription?.planName || 'Team Member'}
                                </span>
                              </div>
                              <p className="text-[11px] text-neutral-500">
                                UID: <span className="font-mono">{user.uid}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isSuspended
                                  ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                  : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                            </span>
                            {expiresAt && (
                              <span className="text-[10px] text-neutral-400 font-medium">
                                {daysRemaining !== null ? `${daysRemaining}d left` : ''}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Middle row: Credentials Box (ID & Password) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-700 text-xs">
                          {/* User ID */}
                          <div className="space-y-1">
                            <span className="text-[10px] font-semibold uppercase text-neutral-400 tracking-wider">
                              Login ID / Mobile / Email
                            </span>
                            <div className="flex items-center justify-between bg-white dark:bg-neutral-800 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700">
                              <span className="font-mono font-bold text-neutral-900 dark:text-neutral-100 truncate mr-2">
                                {loginId}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(loginId);
                                  setCopiedUserId(user.uid);
                                  setTimeout(() => setCopiedUserId(null), 2000);
                                  toast.showSuccess('Copied', `Login ID ${loginId} copied to clipboard.`);
                                }}
                                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer p-0.5"
                                title="Copy Login ID"
                              >
                                {copiedUserId === user.uid ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Password */}
                          <div className="space-y-1">
                            <span className="text-[10px] font-semibold uppercase text-neutral-400 tracking-wider">
                              Password
                            </span>
                            <div className="flex items-center justify-between bg-white dark:bg-neutral-800 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700">
                              <span className="font-mono font-bold text-neutral-900 dark:text-neutral-100 truncate mr-2">
                                {isRevealed ? passwordVal : '••••••••'}
                              </span>
                              <div className="flex items-center space-x-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealUserPasswordId(isRevealed ? null : user.uid)
                                  }
                                  className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer p-0.5"
                                  title={isRevealed ? 'Hide Password' : 'Show Password'}
                                >
                                  {isRevealed ? (
                                    <EyeOff className="w-3.5 h-3.5 text-amber-500" />
                                  ) : (
                                    <Eye className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(passwordVal);
                                    toast.showSuccess('Password Copied', 'Team user password copied.');
                                  }}
                                  className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer p-0.5"
                                  title="Copy Password"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Bottom row: Direct Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="text-[11px] text-neutral-500">
                            📱 Max WhatsApp: <strong>{user.subscription?.maxWhatsAppNumbers || 1}</strong>
                          </div>

                          <div className="flex items-center space-x-2">
                            {/* 1. DIRECT WATCH / ENTER USER TENANT WORKSPACE */}
                            <button
                              type="button"
                              onClick={() => handleDirectWatchUser(user)}
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                              title="Directly enter and watch this user's live tenant dashboard"
                            >
                              <LogIn className="w-3.5 h-3.5" />
                              <span>Direct Watch Workspace</span>
                            </button>

                            {/* 2. Reset Password */}
                            <button
                              type="button"
                              onClick={() => {
                                setResettingTenantUser(user);
                                setNewUserPassInput('');
                              }}
                              className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
                              title="Reset password for this user"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                              <span>Reset Pass</span>
                            </button>

                            {/* 3. Delete Sub-User */}
                            <button
                              type="button"
                              onClick={() => handleDeleteTenantUser(user)}
                              className="p-1.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
                              title="Delete this team user"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setViewingAdminUsers(null)}
                className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-semibold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: RESET TEAM USER PASSWORD (FROM MASTER ADMIN) */}
      {resettingTenantUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-sm shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div className="flex items-center space-x-2 text-neutral-900 dark:text-white font-bold text-base">
                <KeyRound className="w-5 h-5 text-amber-600" />
                <span>Reset User Password</span>
              </div>
              <button
                type="button"
                onClick={() => setResettingTenantUser(null)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-neutral-500">
              Set new password for <strong>{resettingTenantUser.displayName || resettingTenantUser.name || 'User'}</strong> (ID: {resettingTenantUser.phone || resettingTenantUser.email || resettingTenantUser.uid}).
            </p>

            <form onSubmit={handleSaveUserPassword} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1 block">
                  New Password
                </label>
                <input
                  type="text"
                  required
                  placeholder="Min 6 characters"
                  value={newUserPassInput}
                  onChange={(e) => setNewUserPassInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono text-xs"
                />
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setResettingTenantUser(null)}
                  className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUserPass}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  {savingUserPass ? 'Saving...' : 'Save Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL: DNS CNAME CONFIGURATION GUIDE & VERIFIER */}
      {dnsGuideModalDomain && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div className="flex items-center space-x-2 text-indigo-600 font-bold text-base">
                <Globe className="w-5 h-5" />
                <span>White-Label Custom Domain Setup Guide</span>
              </div>
              <button
                type="button"
                onClick={() => setDnsGuideModalDomain(null)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 text-xs text-indigo-950 dark:text-indigo-200 space-y-1">
              <p className="font-bold flex items-center space-x-1.5">
                <span>Target Domain:</span>
                <code className="bg-white dark:bg-black/40 px-2 py-0.5 rounded font-mono text-indigo-700 dark:text-indigo-300 font-bold">{dnsGuideModalDomain}</code>
              </p>
              <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Admin apne domain registrar (Cloudflare, GoDaddy, Namecheap, Hostinger etc.) ke DNS Settings me jakar ye <strong>CNAME Record</strong> add karega:
              </p>
            </div>

            {/* DNS Records Table */}
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden text-xs">
              <div className="bg-neutral-50 dark:bg-neutral-800/60 px-4 py-2 font-bold text-neutral-700 dark:text-neutral-300 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <span>DNS Record Details</span>
                <span className="text-[10px] text-neutral-400 font-normal">CNAME Configuration</span>
              </div>
              <div className="p-4 space-y-3 bg-white dark:bg-neutral-900 font-mono text-xs">
                <div className="flex items-center justify-between p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                  <div>
                    <span className="text-[10px] text-neutral-400 block font-sans">Type</span>
                    <strong className="text-emerald-600">CNAME</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText('CNAME');
                      toast.showSuccess('Copied', 'CNAME copied.');
                    }}
                    className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                  <div className="truncate mr-2">
                    <span className="text-[10px] text-neutral-400 block font-sans">Name / Host</span>
                    <strong className="text-neutral-900 dark:text-white truncate">{dnsGuideModalDomain.split('.')[0]}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(dnsGuideModalDomain.split('.')[0]);
                      toast.showSuccess('Copied', 'Host copied.');
                    }}
                    className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                  <div className="truncate mr-2">
                    <span className="text-[10px] text-neutral-400 block font-sans">Points to / Target</span>
                    <strong className="text-indigo-600 truncate">wabacloud.in</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText('wabacloud.in');
                      toast.showSuccess('Copied', 'Target wabacloud.in copied.');
                    }}
                    className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                  <div>
                    <span className="text-[10px] text-neutral-400 block font-sans">TTL</span>
                    <strong className="text-neutral-700 dark:text-neutral-300">Auto / 3600</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Platform Answers to User Questions */}
            <div className="space-y-2 text-[11px] text-neutral-600 dark:text-neutral-300">
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1">
                <p className="font-bold text-emerald-900 dark:text-emerald-300">
                  ✨ Automatic Updates to All White-Label Resellers:
                </p>
                <p className="leading-relaxed">
                  Jab bhi aap Master Admin se application me koi <strong>new feature</strong>, template, bot automation ya updates deploy karenge, wo automatically <strong>sabhi white-label domains ko instantly mil jayega</strong> bina kisi manual DNS change ke!
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-1">
                <p className="font-bold text-purple-900 dark:text-purple-300">
                  🔒 100% Brand Privacy for Admin &amp; Users:
                </p>
                <p className="leading-relaxed">
                  Admin aur unke users jab is domain se login karenge to Login page, header, sidebar aur SMS/email alerts par sirf unka brand name aur contact phone dikhega.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  window.open(`/?preview_domain=${encodeURIComponent(dnsGuideModalDomain)}`, '_blank');
                }}
                className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-semibold cursor-pointer border border-indigo-200 dark:border-indigo-800"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Test Live Preview</span>
              </button>

              <button
                type="button"
                onClick={() => setDnsGuideModalDomain(null)}
                className="px-5 py-2 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-bold text-xs cursor-pointer shadow-md"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
