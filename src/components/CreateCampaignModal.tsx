import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Send,
  Smartphone,
  Users,
  ClipboardPaste,
  Sparkles,
  Info,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  HelpCircle,
  FileText,
  Image as ImageIcon,
  Video,
  FileCheck,
  PhoneCall,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  RefreshCw,
  Zap,
  UploadCloud,
  HardDrive,
  Link as LinkIcon,
  Trash2,
  Clock,
  Calendar,
  Bot,
  Bold,
  Italic,
  Strikethrough,
  Code,
  Smile,
} from 'lucide-react';
import type { Campaign, Template, Contact, ContactGroup, WhatsAppAccount, BotFlow } from '../types/index.ts';
import { useToast } from '../context/ToastContext.tsx';
import { createCampaign, launchCampaign, uploadMediaFile, syncTemplatesFromMeta, sendScheduledCampaignNowApi, subscribeBotFlows } from '../lib/services.ts';
import { CAMPAIGN_DYNAMIC_VARIABLES, resolveCampaignTemplateParam } from '../lib/dynamicVariables.ts';
import {
  renderWhatsAppText,
  WHATSAPP_QUICK_EMOJIS,
} from '../lib/whatsappFormat.tsx';
import {
  convertMarkdownToUnicodeStyles,
  toggleUnicodeStyleOnSelection,
  type UnicodeStyleKey,
} from '../lib/unicodeStyle.ts';

interface CreateCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  organizationId: string;
  activeAccount: WhatsAppAccount | null;
  accounts?: WhatsAppAccount[];
  templates: Template[];
  contacts: Contact[];
  groups: ContactGroup[];
  onSuccess?: () => void;
  initialCloneCampaign?: Campaign | null;
  initialTemplateId?: string | null;
}

export const CreateCampaignModal: React.FC<CreateCampaignModalProps> = ({
  isOpen,
  onClose,
  organizationId,
  activeAccount,
  accounts = [],
  templates,
  contacts,
  groups,
  onSuccess,
  initialCloneCampaign,
  initialTemplateId,
}) => {
  const toast = useToast();

  // Selected WhatsApp Account for Sending
  const availableAccounts = useMemo(() => {
    if (accounts && accounts.length > 0) return accounts;
    if (activeAccount) return [activeAccount];
    return [];
  }, [accounts, activeAccount]);

  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    initialCloneCampaign?.whatsAppAccountId || activeAccount?.id || ''
  );

  const currentAccount = useMemo(() => {
    return (
      availableAccounts.find((a) => a.id === selectedAccountId) ||
      activeAccount ||
      availableAccounts[0] ||
      null
    );
  }, [availableAccounts, selectedAccountId, activeAccount]);

  // Sync state for Meta templates
  const [isSyncingTemplates, setIsSyncingTemplates] = useState(false);

  // Sync selectedAccountId if activeAccount changes or modal reopens
  useEffect(() => {
    if (isOpen) {
      if (initialCloneCampaign?.whatsAppAccountId) {
        setSelectedAccountId(initialCloneCampaign.whatsAppAccountId);
      } else if (activeAccount?.id && !selectedAccountId) {
        setSelectedAccountId(activeAccount.id);
      }
    }
  }, [isOpen, initialCloneCampaign, activeAccount?.id]);

  const handleAccountChange = (newAccId: string) => {
    setSelectedAccountId(newAccId);
    setSelectedTemplateId('');
    setTemplateVariables({});
    setButtonFlowBindings({});
  };

  const handleSyncTemplates = async () => {
    if (!organizationId || !currentAccount) {
      toast.showWarning('No Account', 'Please select a WhatsApp sender account first.');
      return;
    }
    if (!currentAccount.wabaId) {
      toast.showWarning('Missing WABA ID', 'This account has no WABA ID configured for template sync.');
      return;
    }
    setIsSyncingTemplates(true);
    try {
      const count = await syncTemplatesFromMeta(
        organizationId,
        currentAccount.wabaId,
        currentAccount.id,
        currentAccount.customToken
      );
      toast.showSuccess(
        'Templates Synced',
        `Successfully synced ${count} template(s) from Meta for ${currentAccount.displayPhoneNumber}.`
      );
    } catch (err: any) {
      toast.showError('Sync Failed', err?.message || 'Could not sync templates from Meta.');
    } finally {
      setIsSyncingTemplates(false);
    }
  };

  // Campaign basics
  const [campName, setCampName] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  // Audience Mode: 'group' | 'manual' | 'both' (default to 'manual' paste per user preference)
  const [audienceMode, setAudienceMode] = useState<'group' | 'manual' | 'both'>('manual');
  const [selectedGroupId, setSelectedGroupId] = useState('all');

  // Manual Numbers Paste input
  const [manualNumbersText, setManualNumbersText] = useState('');
  const [defaultCountryCode, setDefaultCountryCode] = useState('91');

  // Dynamic variables & media
  const [templateVariables, setTemplateVariables] = useState<Record<string, string>>({});
  const [activeVariableKey, setActiveVariableKey] = useState<string>('');
  const [showVarEmojiPicker, setShowVarEmojiPicker] = useState(false);
  const varInputRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  const varSelectionRef = React.useRef<Record<string, { start: number; end: number }>>({});
  const [campaignMediaUrl, setCampaignMediaUrl] = useState('');
  const [campaignMediaPreviewUrl, setCampaignMediaPreviewUrl] = useState('');

  // Smart Template Quick-Reply Button -> Chatbot Flow Bindings (per-campaign isolation: 2x4 vs 2x2 with same template!)
  const [orgBotFlows, setOrgBotFlows] = useState<BotFlow[]>([]);
  const [buttonFlowBindings, setButtonFlowBindings] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!isOpen || !organizationId) return;
    const unsub = subscribeBotFlows(
      organizationId,
      (flows) => setOrgBotFlows(flows),
      () => {}
    );
    return () => unsub();
  }, [isOpen, organizationId]);

  const availableBotFlowsForAccount = useMemo(() => {
    const cleanAccPhone = (currentAccount?.displayPhoneNumber || '').replace(/[^0-9]/g, '');
    const accPhoneId = currentAccount?.phoneNumberId || '';
    return orgBotFlows.filter((f) => {
      if (!f.enabled || f.status === 'paused') return false;
      const fp = (f.phoneNumberId || '').trim();
      if (!fp || fp === 'all') return true;
      const cleanFp = fp.replace(/[^0-9]/g, '');
      const cleanFlowDisplay = (f.displayPhoneNumber || '').replace(/[^0-9]/g, '');
      return (
        fp === accPhoneId ||
        (cleanAccPhone && (cleanFp === cleanAccPhone || cleanFlowDisplay === cleanAccPhone))
      );
    });
  }, [orgBotFlows, currentAccount]);

  // Broadcast Schedule Mode: 'immediate' | 'schedule'
  const [scheduleMode, setScheduleMode] = useState<'immediate' | 'schedule'>('immediate');
  const [scheduledDateTime, setScheduledDateTime] = useState<string>('');

  const formatLocalDateTimeInput = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const year = d.getFullYear();
    const month = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    const hours = pad(d.getHours());
    const minutes = pad(d.getMinutes());
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const getQuickPresetTime = (minutesAhead: number) => {
    const target = new Date(Date.now() + minutesAhead * 60 * 1000);
    return formatLocalDateTimeInput(target);
  };

  const getTomorrowPresetTime = (hours: number, minutes: number = 0) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(hours, minutes, 0, 0);
    return formatLocalDateTimeInput(tomorrow);
  };

  const getRelativeScheduleText = (dateTimeStr: string) => {
    if (!dateTimeStr) return '';
    const target = new Date(dateTimeStr);
    const diffMs = target.getTime() - Date.now();
    if (isNaN(diffMs)) return 'Invalid date';
    if (diffMs <= 0) return 'Past time selected - please select a future time.';

    const diffMins = Math.floor(diffMs / (60 * 1000));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      const remHours = diffHours % 24;
      return `In ${diffDays} day${diffDays > 1 ? 's' : ''}${remHours > 0 ? ` and ${remHours} hr${remHours > 1 ? 's' : ''}` : ''}`;
    }
    if (diffHours > 0) {
      const remMins = diffMins % 60;
      return `In ${diffHours} hr${diffHours > 1 ? 's' : ''}${remMins > 0 ? ` and ${remMins} min${remMins > 1 ? 's' : ''}` : ''}`;
    }
    return `In ${diffMins} minute${diffMins > 1 ? 's' : ''}`;
  };

  // Pre-fill state when cloning an existing campaign (Re-Campaign flow)
  useEffect(() => {
    if (!isOpen) return;

    if (initialCloneCampaign) {
      setCampName(`${initialCloneCampaign.name} (Copy)`);

      // Template selection matching by ID, meta ID, or name
      const matchingTpl = templates.find(
        (t) =>
          t.id === initialCloneCampaign.templateId ||
          t.metaTemplateId === initialCloneCampaign.templateId ||
          t.name.toLowerCase() === (initialCloneCampaign.templateName || '').toLowerCase()
      );
      setSelectedTemplateId(matchingTpl ? matchingTpl.id : initialCloneCampaign.templateId || '');

      // Pre-fill variables & button-to-flow bindings
      const clonedVars: Record<string, string> = {};
      const clonedButtonFlows: Record<number, string> = {};
      if (initialCloneCampaign.variableValues) {
        Object.entries(initialCloneCampaign.variableValues).forEach(([k, v]) => {
          if (k.startsWith('body_')) {
            clonedVars[k.replace('body_', '')] = convertMarkdownToUnicodeStyles(String(v));
          } else if (/^\d+$/.test(k)) {
            clonedVars[k] = convertMarkdownToUnicodeStyles(String(v));
          } else if (k.startsWith('qr_payload_') && String(v).startsWith('WABAFLOW:')) {
            const idx = Number(k.replace('qr_payload_', ''));
            if (Number.isInteger(idx) && idx >= 0) {
              clonedButtonFlows[idx] = String(v).slice('WABAFLOW:'.length).trim();
            }
          }
        });
      }
      if (initialCloneCampaign.buttonFlowBindings) {
        Object.entries(initialCloneCampaign.buttonFlowBindings).forEach(([idxStr, meta]) => {
          const idx = Number(idxStr);
          if (Number.isInteger(idx) && idx >= 0 && meta?.flowId) {
            clonedButtonFlows[idx] = meta.flowId;
          }
        });
      }
      setTemplateVariables(clonedVars);
      setButtonFlowBindings(clonedButtonFlows);

      // Pre-fill media attachment (image, video, document)
      const cloneAccount =
        availableAccounts.find(
          (a) =>
            a.id === initialCloneCampaign.whatsAppAccountId ||
            a.phoneNumberId === initialCloneCampaign.phoneNumberId
        ) || currentAccount;

      const clonedMediaId =
        initialCloneCampaign.variableValues?.header_media_id ||
        initialCloneCampaign.variableValues?.media_id ||
        initialCloneCampaign.scheduleData?.variableValues?.header_media_id ||
        initialCloneCampaign.scheduleData?.variableValues?.media_id ||
        (initialCloneCampaign as any).headerMediaId;

      let media =
        initialCloneCampaign.headerMediaUrl ||
        initialCloneCampaign.variableValues?.header_media_url ||
        initialCloneCampaign.variableValues?.headerMediaUrl ||
        initialCloneCampaign.variableValues?.media_url ||
        initialCloneCampaign.scheduleData?.variableValues?.header_media_url ||
        (initialCloneCampaign as any).mediaUrl ||
        '';

      // Ignore dead ephemeral blob URLs from past sessions
      if (media.startsWith('blob:')) {
        media = '';
      }
      if (!media && clonedMediaId) {
        media = String(clonedMediaId);
      }
      if (!media) {
        media = matchingTpl?.components?.find((c) => c.type === 'HEADER')?.example?.header_handle?.[0] || '';
      }

      if (media) {
        const trimmedMedia = media.trim();
        const urlMediaIdMatch = trimmedMedia.match(/[?&]mediaId=([^&]+)/i);
        const extractedUrlMediaId = urlMediaIdMatch ? decodeURIComponent(urlMediaIdMatch[1]) : '';
        const isNumericId = /^\d+$/.test(trimmedMedia);
        const effectiveMediaId =
          (isNumericId ? trimmedMedia : '') ||
          extractedUrlMediaId ||
          (clonedMediaId ? String(clonedMediaId).trim() : '');

        const buildProxyUrl = (baseParams: Record<string, string>, includeToken: boolean) => {
          const params = new URLSearchParams(baseParams);
          const pId = initialCloneCampaign.phoneNumberId || cloneAccount?.phoneNumberId;
          const aId = initialCloneCampaign.whatsAppAccountId || cloneAccount?.id;
          if (pId) params.set('phoneNumberId', pId);
          if (organizationId) params.set('orgId', organizationId);
          if (aId) params.set('accountId', aId);
          if (includeToken && cloneAccount?.customToken) params.set('token', cloneAccount.customToken);
          return `/api/meta/media-proxy?${params.toString()}`;
        };

        let storedMediaUrl = trimmedMedia;
        let previewUrl = trimmedMedia;

        if (isNumericId || trimmedMedia.includes('/api/meta/media-proxy')) {
          const targetId = effectiveMediaId || trimmedMedia;
          if (targetId && !trimmedMedia.includes('url=')) {
            storedMediaUrl = buildProxyUrl({ mediaId: targetId }, false);
            previewUrl = buildProxyUrl({ mediaId: targetId }, true);
          } else {
            const existingQs = trimmedMedia.split('?')[1] || '';
            const existingParams = Object.fromEntries(new URLSearchParams(existingQs).entries());
            storedMediaUrl = buildProxyUrl(existingParams, false);
            previewUrl = buildProxyUrl(existingParams, true);
          }
        } else if (trimmedMedia.includes('lookaside.fbsbx.com') || trimmedMedia.includes('scontent.whatsapp.net')) {
          previewUrl = buildProxyUrl({ url: trimmedMedia }, true);
        }

        const rawName = trimmedMedia.split('/').pop()?.split('?')[0] || 'cloned_media_attachment';
        const decodedName = decodeURIComponent(rawName);
        const cleanName =
          decodedName === 'media-proxy' || /^\d+$/.test(decodedName)
            ? effectiveMediaId
              ? `Campaign Media (${effectiveMediaId})`
              : 'Cloned Campaign Media'
            : decodedName;

        const ext = cleanName.split('.').pop()?.toLowerCase() || '';
        let contentType = 'image/jpeg';
        if (['png'].includes(ext)) contentType = 'image/png';
        else if (['webp'].includes(ext)) contentType = 'image/webp';
        else if (['mp4', '3gp'].includes(ext)) contentType = 'video/mp4';
        else if (['pdf'].includes(ext)) contentType = 'application/pdf';

        setCampaignMediaUrl(storedMediaUrl);
        setCampaignMediaPreviewUrl(previewUrl);
        setUploadedCampaignMedia({
          filename: cleanName,
          originalName: cleanName,
          url: previewUrl,
          fullUrl: previewUrl.startsWith('http')
            ? previewUrl
            : `${typeof window !== 'undefined' ? window.location.origin : ''}${previewUrl}`,
          id: effectiveMediaId || undefined,
          metaMediaId: effectiveMediaId || undefined,
          size: 1024 * 150,
          contentType,
        });
        setCampaignMediaSourceMode('upload');
      } else {
        setCampaignMediaUrl('');
        setCampaignMediaPreviewUrl('');
        setUploadedCampaignMedia(null);
      }

      // Pre-fill schedule mode if cloned campaign was scheduled
      if (initialCloneCampaign.scheduledAt) {
        setScheduleMode('schedule');
        const scDate = new Date(initialCloneCampaign.scheduledAt);
        if (scDate.getTime() > Date.now()) {
          setScheduledDateTime(formatLocalDateTimeInput(scDate));
        } else {
          setScheduledDateTime(getQuickPresetTime(60));
        }
      } else {
        setScheduleMode('immediate');
        setScheduledDateTime(getQuickPresetTime(60));
      }

      // Default to manual paste mode so user can immediately input new phone numbers
      setAudienceMode('manual');
      setManualNumbersText('');
      setErrorMsg(null);
    } else if (initialTemplateId) {
      // Direct template-to-campaign flow
      const targetTpl = templates.find((t) => t.id === initialTemplateId || t.metaTemplateId === initialTemplateId);
      if (targetTpl) {
        setSelectedTemplateId(targetTpl.id);
        setCampName(`${targetTpl.name} Broadcast`);
        if (targetTpl.whatsAppAccountId && availableAccounts.some((a) => a.id === targetTpl.whatsAppAccountId)) {
          setSelectedAccountId(targetTpl.whatsAppAccountId);
        }
        const sampleHeaderHandle = targetTpl.components?.find((c) => c.type === 'HEADER')?.example?.header_handle?.[0];
        if (sampleHeaderHandle) {
          setCampaignMediaUrl(sampleHeaderHandle);
          setCampaignMediaPreviewUrl(sampleHeaderHandle);
          const rawName = sampleHeaderHandle.split('/').pop()?.split('?')[0] || 'template_header_media';
          setUploadedCampaignMedia({
            filename: rawName,
            originalName: rawName,
            url: sampleHeaderHandle,
            fullUrl: sampleHeaderHandle,
            size: 1024 * 100,
            contentType: 'image/jpeg',
          });
          setCampaignMediaSourceMode('upload');
        } else {
          setCampaignMediaUrl('');
          setCampaignMediaPreviewUrl('');
          setUploadedCampaignMedia(null);
        }
      } else {
        setSelectedTemplateId(initialTemplateId);
        setCampName(`Broadcast ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}`);
        setCampaignMediaUrl('');
        setCampaignMediaPreviewUrl('');
        setUploadedCampaignMedia(null);
      }
      setTemplateVariables({});
      setButtonFlowBindings({});
      setAudienceMode('manual');
      setManualNumbersText('');
      setScheduleMode('immediate');
      setScheduledDateTime(getQuickPresetTime(60));
      setErrorMsg(null);
    } else {
      // Check if navigated from CRM Leads 1-Click Retargeting
      const prefillRaw = sessionStorage.getItem('prefill_broadcast_audience');
      const prefillTag = sessionStorage.getItem('prefill_broadcast_source_tag');
      let prefilledText = '';
      let prefilledName = '';

      if (prefillRaw) {
        try {
          const parsed = JSON.parse(prefillRaw) as Array<{ name?: string; phone: string }>;
          if (Array.isArray(parsed) && parsed.length > 0) {
            prefilledText = parsed
              .map((item) => (item.name && item.name !== item.phone ? `${item.name}: ${item.phone}` : item.phone))
              .join('\n');
            prefilledName = prefillTag || `CRM Retargeting (${parsed.length} Leads)`;
          }
        } catch {}
        sessionStorage.removeItem('prefill_broadcast_audience');
        sessionStorage.removeItem('prefill_broadcast_source_tag');
      }

      // Default new campaign reset (or prefill from CRM retargeting)
      setCampName(prefilledName);
      if (!selectedTemplateId && templates.length > 0) {
        const approved = templates.filter((t) => t.status === 'APPROVED');
        if (approved.length > 0) setSelectedTemplateId(approved[0].id);
      }
      setTemplateVariables({});
      setButtonFlowBindings({});
      setCampaignMediaUrl('');
      setCampaignMediaPreviewUrl('');
      setUploadedCampaignMedia(null);
      setAudienceMode('manual');
      setManualNumbersText(prefilledText);
      setScheduleMode('immediate');
      setScheduledDateTime(getQuickPresetTime(60));
      setErrorMsg(null);
    }
  }, [isOpen, initialCloneCampaign, initialTemplateId, templates]);

  // Campaign media PC upload state
  const [campaignMediaSourceMode, setCampaignMediaSourceMode] = useState<'upload' | 'url'>('upload');
  const [uploadedCampaignMedia, setUploadedCampaignMedia] = useState<{
    filename: string;
    originalName: string;
    url: string;
    fullUrl: string;
    size: number;
    contentType: string;
    id?: string;
    metaMediaId?: string;
  } | null>(null);
  const [isUploadingCampaignMedia, setIsUploadingCampaignMedia] = useState(false);
  const [uploadCampaignError, setUploadCampaignError] = useState<string | null>(null);
  const [bannerThumbError, setBannerThumbError] = useState(false);
  const [phonePreviewImgError, setPhonePreviewImgError] = useState(false);
  const campaignFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isDraggingCampaign, setIsDraggingCampaign] = useState(false);

  useEffect(() => {
    setBannerThumbError(false);
    setPhonePreviewImgError(false);
  }, [campaignMediaUrl, campaignMediaPreviewUrl, selectedTemplateId]);

  // Test send state
  const [testPhone, setTestPhone] = useState('');
  const [testSending, setTestSending] = useState(false);
  const [testStatus, setTestStatus] = useState<string | null>(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobileActiveTab, setMobileActiveTab] = useState<'setup' | 'preview'>('setup');

  // Parse template components - strictly filtered by the selected WhatsApp Account
  const approvedTemplates = useMemo(() => {
    if (!currentAccount) {
      return templates.filter((t) => t.status === 'APPROVED');
    }

    return templates.filter((t) => {
      if (t.status !== 'APPROVED') return false;

      // 1. Direct match on account ID, phone number ID, or WABA ID
      if (t.whatsAppAccountId) {
        return (
          t.whatsAppAccountId === currentAccount.id ||
          t.whatsAppAccountId === currentAccount.phoneNumberId ||
          t.whatsAppAccountId === currentAccount.wabaId
        );
      }

      // 2. Check wabaId property on template
      if ((t as any).wabaId && currentAccount.wabaId) {
        return (t as any).wabaId === currentAccount.wabaId;
      }

      // 3. Fallback: If template has no explicit account ID, and there's only 1 account, allow it
      if (!t.whatsAppAccountId && availableAccounts.length <= 1) {
        return true;
      }

      return false;
    });
  }, [templates, currentAccount, availableAccounts.length]);

  // Ensure selectedTemplateId stays synchronized with the current account's approved templates
  useEffect(() => {
    if (!isOpen) return;
    if (initialCloneCampaign) return; // Preserve cloned template and variables from being wiped
    if (approvedTemplates.length > 0) {
      const exists = approvedTemplates.some(
        (t) => t.id === selectedTemplateId || t.metaTemplateId === selectedTemplateId
      );
      if (!exists) {
        setSelectedTemplateId(approvedTemplates[0].id);
        setTemplateVariables({});
      }
    } else if (selectedTemplateId) {
      setSelectedTemplateId('');
      setTemplateVariables({});
    }
  }, [isOpen, approvedTemplates, selectedTemplateId, initialCloneCampaign]);

  const selectedTemplate = useMemo(() => {
    // 1. Try matching by ID, Meta Template ID, or Name in approvedTemplates
    let match = approvedTemplates.find(
      (t) =>
        t.id === selectedTemplateId ||
        t.metaTemplateId === selectedTemplateId ||
        t.name.toLowerCase() === (selectedTemplateId || '').toLowerCase()
    );
    if (match) return match;

    // 2. Try matching in all templates
    match = templates.find(
      (t) =>
        t.id === selectedTemplateId ||
        t.metaTemplateId === selectedTemplateId ||
        t.name.toLowerCase() === (selectedTemplateId || '').toLowerCase()
    );
    if (match) return match;

    // 3. Fallback to cloned campaign template
    if (initialCloneCampaign?.template) return initialCloneCampaign.template as Template;
    if ((initialCloneCampaign as any)?.scheduleData?.template) return (initialCloneCampaign as any).scheduleData.template as Template;

    // 4. Default to first approved template or first template
    if (approvedTemplates.length > 0) return approvedTemplates[0];
    if (templates.length > 0) return templates[0];

    return null;
  }, [approvedTemplates, templates, selectedTemplateId, initialCloneCampaign]);

  const headerComponent = selectedTemplate?.components?.find((c) => String(c.type || '').toUpperCase() === 'HEADER');
  const bodyComponent = selectedTemplate?.components?.find((c) => String(c.type || '').toUpperCase() === 'BODY');
  const footerComponent = selectedTemplate?.components?.find((c) => String(c.type || '').toUpperCase() === 'FOOTER');
  const buttonsComponent = selectedTemplate?.components?.find((c) => String(c.type || '').toUpperCase() === 'BUTTONS');

  const bodyText = bodyComponent?.text || '';
  const bodyMatches = bodyText.match(/\{\{(\d+)\}\}/g) || [];
  const requiredVariables = Array.from(new Set(bodyMatches.map((m) => m.replace(/[\{\}]/g, ''))));

  const hasHeaderMedia = ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(String(headerComponent?.format || '').toUpperCase());

  // Quick lookup map from CRM contacts so pasted numbers automatically resolve {{profilename}}
  const contactNameByDigits = useMemo(() => {
    const map = new Map<string, string>();
    contacts.forEach((c) => {
      const digits = String(c.phone || '').replace(/[^0-9]/g, '');
      const cleanName = String(c.name || '').trim();
      if (!digits || !cleanName || cleanName.replace(/[^0-9]/g, '') === digits) return;
      map.set(digits, cleanName);
      if (digits.length >= 10) map.set(digits.slice(-10), cleanName);
    });
    return map;
  }, [contacts]);

  // Parse manual numbers
  const parsedManualRecipients = useMemo(() => {
    if (!manualNumbersText.trim()) return [];
    const lines = manualNumbersText.split(/[\n,;]+/);
    const valid: Array<{ phone: string; name?: string }> = [];
    const seen = new Set<string>();

    for (let raw of lines) {
      raw = raw.trim();
      if (!raw) continue;

      let name = '';
      let phonePart = raw;

      if (raw.includes(':')) {
        const parts = raw.split(':');
        name = parts[0].trim();
        phonePart = parts[1].trim();
      }

      let digits = phonePart.replace(/[^0-9]/g, '');
      if (digits.length === 10 && defaultCountryCode) {
        digits = `${defaultCountryCode.replace(/[^0-9]/g, '')}${digits}`;
      }

      if (digits.length >= 10 && digits.length <= 15 && !seen.has(digits)) {
        seen.add(digits);
        const matchedContactName =
          name ||
          contactNameByDigits.get(digits) ||
          contactNameByDigits.get(digits.slice(-10)) ||
          undefined;
        valid.push({
          phone: `+${digits}`,
          name: matchedContactName,
        });
      }
    }
    return valid;
  }, [manualNumbersText, defaultCountryCode, contactNameByDigits]);

  // Group contacts recipients
  const groupRecipients = useMemo(() => {
    if (audienceMode === 'manual') return [];
    return contacts.filter((c) => {
      if (c.optInStatus !== 'opted_in') return false;
      if (selectedGroupId === 'all') return true;
      return c.groups && c.groups.includes(selectedGroupId);
    });
  }, [contacts, selectedGroupId, audienceMode]);

  // Combined Unique Target Recipients
  const totalTargetRecipients = useMemo(() => {
    const list: Array<{ phone: string; name?: string }> = [];
    const seen = new Set<string>();

    if (audienceMode === 'group' || audienceMode === 'both') {
      groupRecipients.forEach((c) => {
        const clean = c.phone.replace(/[^0-9]/g, '');
        if (!seen.has(clean)) {
          seen.add(clean);
          list.push({ phone: c.phone, name: c.name });
        }
      });
    }

    if (audienceMode === 'manual' || audienceMode === 'both') {
      parsedManualRecipients.forEach((m) => {
        const clean = m.phone.replace(/[^0-9]/g, '');
        if (!seen.has(clean)) {
          seen.add(clean);
          list.push(m);
        }
      });
    }

    return list;
  }, [audienceMode, groupRecipients, parsedManualRecipients]);

  const effectiveActiveVarKey =
    activeVariableKey && requiredVariables.includes(activeVariableKey)
      ? activeVariableKey
      : requiredVariables[0] || '';

  const previewSampleCtx = useMemo(
    () => ({
      profileName: totalTargetRecipients[0]?.name || 'Rajesh Patel',
      senderNumber: totalTargetRecipients[0]?.phone || '+91 9876543210',
      businessName: currentAccount?.verifiedName || 'Your Business',
      businessNumber: currentAccount?.displayPhoneNumber || '',
      wabaId: currentAccount?.wabaId || '',
      campaignName: campName.trim() || selectedTemplate?.name || 'Broadcast',
      templateName: selectedTemplate?.name || '',
    }),
    [totalTargetRecipients, currentAccount, campName, selectedTemplate]
  );

  // Dynamic preview text with user variable + live dynamic token replacements (exact match to Meta dispatch!)
  const previewBodyText = useMemo(() => {
    if (!bodyText) return 'Select an approved template from the left to view real-time WhatsApp message preview.';
    let preview = bodyText;
    requiredVariables.forEach((v) => {
      const rawVal = templateVariables[v] || (v === '1' ? previewSampleCtx.profileName : `[Value {{${v}}}]`);
      const resolvedVal = resolveCampaignTemplateParam(rawVal, previewSampleCtx);
      preview = preview.replace(new RegExp(`\\{\\{${v}\\}\\}`, 'g'), resolvedVal);
    });
    return preview;
  }, [bodyText, requiredVariables, templateVariables, previewSampleCtx]);

  const handleFormatActiveVariable = (styleKey: UnicodeStyleKey) => {
    const targetKey = effectiveActiveVarKey;
    if (!targetKey) return;
    const cur = templateVariables[targetKey] || '';
    const el = varInputRefs.current[targetKey];
    const saved = varSelectionRef.current[targetKey];
    const start = el && document.activeElement === el
      ? (el.selectionStart ?? cur.length)
      : (saved?.start ?? cur.length);
    const end = el && document.activeElement === el
      ? (el.selectionEnd ?? cur.length)
      : (saved?.end ?? cur.length);

    const { nextValue, selStart, selEnd } = toggleUnicodeStyleOnSelection(cur, start, end, styleKey, {
      wrapWholeIfCollapsed: true,
    });
    setTemplateVariables((prev) => ({ ...prev, [targetKey]: nextValue }));
    varSelectionRef.current[targetKey] = { start: selStart, end: selEnd };
    requestAnimationFrame(() => {
      const targetEl = varInputRefs.current[targetKey];
      if (targetEl) {
        targetEl.focus();
        targetEl.setSelectionRange(selStart, selEnd);
      }
    });
  };

  const handleInsertIntoActiveVariable = (textToInsert: string) => {
    const targetKey = effectiveActiveVarKey;
    if (!targetKey || !textToInsert) return;
    const cur = templateVariables[targetKey] || '';
    const el = varInputRefs.current[targetKey];
    const saved = varSelectionRef.current[targetKey];
    const start = el && document.activeElement === el
      ? (el.selectionStart ?? cur.length)
      : (saved?.start ?? cur.length);
    const end = el && document.activeElement === el
      ? (el.selectionEnd ?? cur.length)
      : (saved?.end ?? cur.length);

    const nextValue = `${cur.slice(0, start)}${textToInsert}${cur.slice(end)}`;
    const nextCaret = start + textToInsert.length;
    setTemplateVariables((prev) => ({ ...prev, [targetKey]: nextValue }));
    varSelectionRef.current[targetKey] = { start: nextCaret, end: nextCaret };
    requestAnimationFrame(() => {
      const targetEl = varInputRefs.current[targetKey];
      if (targetEl) {
        targetEl.focus();
        targetEl.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  if (!isOpen) return null;

  const handleCampaignFileSelected = async (file: File) => {
    if (!file) return;
    const format = String(headerComponent?.format || '').toUpperCase();
    if (format === 'IMAGE' && !file.type.startsWith('image/')) {
      setUploadCampaignError('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    if (format === 'VIDEO' && !file.type.startsWith('video/')) {
      setUploadCampaignError('Please select a valid video file (MP4, 3GP).');
      return;
    }
    if (format === 'DOCUMENT' && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadCampaignError('Please select a valid PDF document.');
      return;
    }

    setUploadCampaignError(null);
    setIsUploadingCampaignMedia(true);

    // Instant local preview in phone chassis (0ms latency)
    const localPreviewUrl = URL.createObjectURL(file);
    setCampaignMediaPreviewUrl(localPreviewUrl);
    setUploadedCampaignMedia({
      filename: file.name,
      originalName: file.name,
      url: localPreviewUrl,
      fullUrl: localPreviewUrl,
      size: file.size,
      contentType: file.type,
    });

    try {
      const res = await uploadMediaFile(file, currentAccount?.customToken, currentAccount?.phoneNumberId);
      setUploadedCampaignMedia(res);
      const mediaId = res.metaMediaId || res.id;
      const proxyParams = new URLSearchParams();
      if (mediaId) proxyParams.set('mediaId', String(mediaId));
      if (currentAccount?.phoneNumberId) proxyParams.set('phoneNumberId', currentAccount.phoneNumberId);
      if (organizationId) proxyParams.set('orgId', organizationId);
      const displayUrl =
        (res.url && !res.url.startsWith('blob:') ? res.url : '') ||
        (res.fullUrl && !res.fullUrl.startsWith('blob:') ? res.fullUrl : '') ||
        (mediaId ? `/api/meta/media-proxy?${proxyParams.toString()}` : '') ||
        localPreviewUrl;

      setCampaignMediaUrl(displayUrl);
      setCampaignMediaPreviewUrl(localPreviewUrl || displayUrl);
    } catch (err: any) {
      setUploadCampaignError(err.message || 'Failed to upload media from PC.');
    } finally {
      setIsUploadingCampaignMedia(false);
    }
  };

  // Send Test Message
  const handleSendTestMessage = async () => {
    if (!currentAccount || !selectedTemplate || !testPhone.trim()) {
      const msg = 'Please specify a test phone number with country code and select an approved template.';
      setTestStatus(msg);
      toast.showWarning('Missing Details', msg);
      return;
    }

    setTestSending(true);
    setTestStatus('Sending test message via Meta Cloud API...');

    try {
      const variablePayload: Record<string, string> = {};
      requiredVariables.forEach((k) => {
        variablePayload[`body_${k}`] = templateVariables[k] || `Customer`;
      });

      const testMediaId =
        uploadedCampaignMedia?.metaMediaId ||
        uploadedCampaignMedia?.id ||
        campaignMediaUrl.match(/[?&]mediaId=(\d+)/i)?.[1];
      if (testMediaId && /^\d+$/.test(String(testMediaId).trim())) {
        variablePayload.header_media_id = String(testMediaId).trim();
      } else if (campaignMediaUrl && /^\d{10,}$/.test(campaignMediaUrl.trim())) {
        variablePayload.header_media_id = campaignMediaUrl.trim();
      }

      if (campaignMediaUrl.trim() && !campaignMediaUrl.startsWith('blob:')) {
        variablePayload.header_media_url = campaignMediaUrl.trim();
      } else if (uploadedCampaignMedia?.fullUrl && !uploadedCampaignMedia.fullUrl.startsWith('blob:')) {
        variablePayload.header_media_url = uploadedCampaignMedia.fullUrl;
      }

      // Attach hidden WABAFLOW:<flowId> payloads for linked Quick Reply buttons
      Object.entries(buttonFlowBindings).forEach(([idxStr, flowId]) => {
        if (flowId && flowId.trim()) {
          variablePayload[`qr_payload_${idxStr}`] = `WABAFLOW:${flowId.trim()}`;
        }
      });

      const cleanTestDigits = testPhone.replace(/[^0-9]/g, '');
      const matchedTestName =
        contactNameByDigits.get(cleanTestDigits) ||
        (cleanTestDigits.length >= 10 ? contactNameByDigits.get(cleanTestDigits.slice(-10)) : undefined) ||
        '';

      const res = await fetch('/api/meta/send-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(organizationId ? { 'x-organization-id': organizationId } : {}),
          ...(currentAccount.customToken ? { 'x-meta-token': currentAccount.customToken } : {}),
        },
        body: JSON.stringify({
          organizationId,
          phoneNumberId: currentAccount.phoneNumberId,
          recipientPhone: testPhone.trim(),
          recipientName: matchedTestName,
          businessName: currentAccount.verifiedName || '',
          businessNumber: currentAccount.displayPhoneNumber || '',
          wabaId: currentAccount.wabaId || '',
          campaignName: campName.trim() || selectedTemplate.name,
          type: 'template',
          customToken: currentAccount.customToken,
          variableValues: variablePayload,
          template: {
            name: selectedTemplate.name,
            language: selectedTemplate.language || 'en_US',
            components: selectedTemplate.components || [],
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send test message.');
      }

      const successMsg = `Test template sent successfully to ${testPhone}!`;
      setTestStatus(successMsg);
      toast.showSuccess('Test Message Sent', successMsg);
    } catch (err: any) {
      const errMsg = err?.message || 'Error sending test message';
      setTestStatus(errMsg);
      toast.showError('Test Send Failed', errMsg);
    } finally {
      setTestSending(false);
    }
  };

  // Launch Campaign
  const handleLaunchCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationId || !currentAccount || !selectedTemplate) {
      const msg = 'Active WhatsApp account and approved template are required.';
      setErrorMsg(msg);
      toast.showWarning('Prerequisites Missing', msg);
      return;
    }

    if (totalTargetRecipients.length === 0) {
      const msg = 'No recipients selected. Please choose a group with opted-in contacts or paste manual phone numbers.';
      setErrorMsg(msg);
      toast.showWarning('No Recipients', msg);
      return;
    }

    // Schedule Validation
    if (scheduleMode === 'schedule') {
      if (!scheduledDateTime) {
        const msg = 'Please choose a future date and time for scheduled broadcast.';
        setErrorMsg(msg);
        toast.showWarning('Date/Time Required', msg);
        return;
      }
      const targetTime = new Date(scheduledDateTime).getTime();
      if (isNaN(targetTime) || targetTime <= Date.now() + 60 * 1000) {
        const msg = 'Scheduled broadcast time must be at least 1 minute in the future.';
        setErrorMsg(msg);
        toast.showWarning('Invalid Schedule Time', msg);
        return;
      }
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Prepare variables
      const campaignVariables: Record<string, string> = {};
      requiredVariables.forEach((k) => {
        campaignVariables[`body_${k}`] = templateVariables[k] || `Customer`;
      });

      const launchMediaId =
        uploadedCampaignMedia?.metaMediaId ||
        uploadedCampaignMedia?.id ||
        campaignMediaUrl.match(/[?&]mediaId=(\d+)/i)?.[1];
      if (launchMediaId && /^\d+$/.test(String(launchMediaId).trim())) {
        campaignVariables.header_media_id = String(launchMediaId).trim();
      } else if (campaignMediaUrl && /^\d{10,}$/.test(campaignMediaUrl.trim())) {
        campaignVariables.header_media_id = campaignMediaUrl.trim();
      }

      if (campaignMediaUrl.trim() && !campaignMediaUrl.startsWith('blob:')) {
        campaignVariables.header_media_url = campaignMediaUrl.trim();
      } else if (uploadedCampaignMedia?.fullUrl && !uploadedCampaignMedia.fullUrl.startsWith('blob:')) {
        campaignVariables.header_media_url = uploadedCampaignMedia.fullUrl;
      }

      // Attach hidden WABAFLOW:<flowId> payloads for linked Quick Reply buttons (zero keyword conflict across campaigns!)
      const serializedButtonFlowBindings: Record<string, { flowId: string; flowName?: string; buttonText?: string }> = {};
      const tplButtons = Array.isArray(buttonsComponent?.buttons) ? buttonsComponent.buttons : [];
      Object.entries(buttonFlowBindings).forEach(([idxStr, flowId]) => {
        const cleanFlowId = (flowId || '').trim();
        if (!cleanFlowId) return;
        const idxNum = Number(idxStr);
        const btnObj = tplButtons[idxNum];
        const linkedFlow = orgBotFlows.find((f) => f.id === cleanFlowId);
        campaignVariables[`qr_payload_${idxStr}`] = `WABAFLOW:${cleanFlowId}`;
        serializedButtonFlowBindings[idxStr] = {
          flowId: cleanFlowId,
          flowName: linkedFlow?.name,
          buttonText: btnObj?.text,
        };
      });
      const hasButtonFlowBindings = Object.keys(serializedButtonFlowBindings).length > 0;

      const campaignName = campName.trim() || `${selectedTemplate.name} Broadcast`;

      const buildRecipientVariables = (c: any) => {
        const merged: Record<string, string> = { ...campaignVariables };
        if (c.name && !merged.body_1) {
          merged.body_1 = c.name;
          merged.name = c.name;
        }
        if (c.customFields && typeof c.customFields === 'object') {
          Object.entries(c.customFields).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).trim()) {
              const valStr = String(v).trim();
              merged[k] = valStr;
              const matchNum = k.match(/(?:var|param|body)?_?(\d+)/i);
              if (matchNum && matchNum[1]) {
                merged[`body_${matchNum[1]}`] = valStr;
                merged[matchNum[1]] = valStr;
              }
            }
          });
        }
        return merged;
      };

      if (scheduleMode === 'schedule') {
        const scheduledIso = new Date(scheduledDateTime).toISOString();
        const campaignPayload = {
          name: campaignName,
          whatsAppAccountId: currentAccount.id,
          phoneNumberId: currentAccount.phoneNumberId,
          templateId: selectedTemplate.id,
          templateName: selectedTemplate.name,
          templateCategory: selectedTemplate.category,
          template: selectedTemplate,
          headerMediaUrl: campaignMediaUrl.trim() || undefined,
          variableValues: campaignVariables,
          ...(hasButtonFlowBindings ? { buttonFlowBindings: serializedButtonFlowBindings } : {}),
          ...(audienceMode !== 'manual' && selectedGroupId !== 'all' ? { groupId: selectedGroupId } : {}),
          recipientCount: totalTargetRecipients.length,
          status: 'scheduled' as const,
          scheduledAt: scheduledIso,
          scheduleData: {
            organizationId,
            phoneNumberId: currentAccount.phoneNumberId,
            template: {
              name: selectedTemplate.name,
              language: selectedTemplate.language || 'en_US',
              components: selectedTemplate.components,
            },
            recipients: totalTargetRecipients.map((c) => ({
              phone: c.phone,
              name: c.name,
              variableValues: buildRecipientVariables(c),
            })),
            customToken: currentAccount.customToken,
            variableValues: campaignVariables,
            campaignName,
            scheduledAt: scheduledIso,
          },
        };

        const campaignId = await createCampaign(organizationId, campaignPayload);
        if (!campaignId) throw new Error('Failed to create scheduled campaign in database.');

        toast.showSuccess(
          'Campaign Scheduled Successfully!',
          `"${campaignName}" is queued to broadcast on ${new Date(scheduledDateTime).toLocaleString()} (${totalTargetRecipients.length} recipients).`
        );

        onSuccess?.();
        onClose();
      } else {
        // Immediate Launch / Ready Campaign
        const scheduleDataPayload = {
          organizationId,
          phoneNumberId: currentAccount.phoneNumberId,
          template: {
            name: selectedTemplate.name,
            language: selectedTemplate.language || 'en_US',
            components: selectedTemplate.components,
          },
          recipients: totalTargetRecipients.map((c) => ({
            phone: c.phone,
            name: c.name,
            variableValues: buildRecipientVariables(c),
          })),
          customToken: currentAccount.customToken,
          variableValues: campaignVariables,
          campaignName,
        };

        const campaignPayload = {
          name: campaignName,
          whatsAppAccountId: currentAccount.id,
          phoneNumberId: currentAccount.phoneNumberId,
          templateId: selectedTemplate.id,
          templateName: selectedTemplate.name,
          templateCategory: selectedTemplate.category,
          template: selectedTemplate,
          headerMediaUrl: campaignMediaUrl.trim() || undefined,
          variableValues: campaignVariables,
          ...(hasButtonFlowBindings ? { buttonFlowBindings: serializedButtonFlowBindings } : {}),
          ...(audienceMode !== 'manual' && selectedGroupId !== 'all' ? { groupId: selectedGroupId } : {}),
          recipientCount: totalTargetRecipients.length,
          status: 'ready' as const,
          scheduleData: scheduleDataPayload,
        };

        const campaignId = await createCampaign(organizationId, campaignPayload);
        if (!campaignId) throw new Error('Failed to create campaign record in database.');

        // Close modal immediately so UI is 100% responsive and never blocks
        onSuccess?.();
        onClose();

        // Trigger background dispatch without blocking user
        sendScheduledCampaignNowApi(organizationId, campaignId)
          .then(() => {
            toast.showSuccess(
              'Broadcast Triggered!',
              `Dispatched "${campaignPayload.name}" to ${totalTargetRecipients.length} recipients in background.`
            );
          })
          .catch((err: any) => {
            console.warn('[handleLaunchCampaign] Background trigger notice:', err);
            toast.showInfo(
              'Campaign Added to List',
              `"${campaignPayload.name}" is ready. You can click ⚡ Trigger in the campaigns list anytime.`
            );
          });
      }
    } catch (err: any) {
      const msg = err?.message || 'Campaign creation failed.';
      setErrorMsg(msg);
      toast.showError('Campaign Creation Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Save campaign to list as Ready (Trigger anytime from campaign list)
  const handleSaveAsReady = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationId || !currentAccount || !selectedTemplate) {
      const msg = 'Active WhatsApp account and approved template are required.';
      setErrorMsg(msg);
      toast.showWarning('Prerequisites Missing', msg);
      return;
    }

    if (totalTargetRecipients.length === 0) {
      const msg = 'No recipients selected. Please choose a group or paste phone numbers.';
      setErrorMsg(msg);
      toast.showWarning('No Recipients', msg);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const campaignVariables: Record<string, string> = {};
      requiredVariables.forEach((k) => {
        campaignVariables[`body_${k}`] = templateVariables[k] || `Customer`;
      });

      const saveMediaId =
        uploadedCampaignMedia?.metaMediaId ||
        uploadedCampaignMedia?.id ||
        campaignMediaUrl.match(/[?&]mediaId=(\d+)/i)?.[1];
      if (saveMediaId && /^\d+$/.test(String(saveMediaId).trim())) {
        campaignVariables.header_media_id = String(saveMediaId).trim();
      } else if (campaignMediaUrl && /^\d{10,}$/.test(campaignMediaUrl.trim())) {
        campaignVariables.header_media_id = campaignMediaUrl.trim();
      }

      if (campaignMediaUrl.trim() && !campaignMediaUrl.startsWith('blob:')) {
        campaignVariables.header_media_url = campaignMediaUrl.trim();
      } else if (uploadedCampaignMedia?.fullUrl && !uploadedCampaignMedia.fullUrl.startsWith('blob:')) {
        campaignVariables.header_media_url = uploadedCampaignMedia.fullUrl;
      }

      // Attach hidden WABAFLOW:<flowId> payloads for linked Quick Reply buttons (also preserved on Save to List / Trigger Later!)
      const serializedButtonFlowBindings: Record<string, { flowId: string; flowName?: string; buttonText?: string }> = {};
      const tplButtons = Array.isArray(buttonsComponent?.buttons) ? buttonsComponent.buttons : [];
      Object.entries(buttonFlowBindings).forEach(([idxStr, flowId]) => {
        const cleanFlowId = (flowId || '').trim();
        if (!cleanFlowId) return;
        const idxNum = Number(idxStr);
        const btnObj = tplButtons[idxNum];
        const linkedFlow = orgBotFlows.find((f) => f.id === cleanFlowId);
        campaignVariables[`qr_payload_${idxStr}`] = `WABAFLOW:${cleanFlowId}`;
        serializedButtonFlowBindings[idxStr] = {
          flowId: cleanFlowId,
          flowName: linkedFlow?.name,
          buttonText: btnObj?.text,
        };
      });
      const hasButtonFlowBindings = Object.keys(serializedButtonFlowBindings).length > 0;

      const campaignName = campName.trim() || `${selectedTemplate.name} Broadcast`;

      const buildRecipientVariables = (c: any) => {
        const merged: Record<string, string> = { ...campaignVariables };
        if (c.name && !merged.body_1) {
          merged.body_1 = c.name;
          merged.name = c.name;
        }
        if (c.customFields && typeof c.customFields === 'object') {
          Object.entries(c.customFields).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).trim()) {
              const valStr = String(v).trim();
              merged[k] = valStr;
              const matchNum = k.match(/(?:var|param|body)?_?(\d+)/i);
              if (matchNum && matchNum[1]) {
                merged[`body_${matchNum[1]}`] = valStr;
                merged[matchNum[1]] = valStr;
              }
            }
          });
        }
        return merged;
      };

      const scheduleDataPayload = {
        organizationId,
        phoneNumberId: currentAccount.phoneNumberId,
        template: {
          name: selectedTemplate.name,
          language: selectedTemplate.language || 'en_US',
          components: selectedTemplate.components,
        },
        recipients: totalTargetRecipients.map((c) => ({
          phone: c.phone,
          name: c.name,
          variableValues: buildRecipientVariables(c),
        })),
        customToken: currentAccount.customToken,
        variableValues: campaignVariables,
        campaignName,
      };

      const campaignPayload = {
        name: campaignName,
        whatsAppAccountId: currentAccount.id,
        phoneNumberId: currentAccount.phoneNumberId,
        templateId: selectedTemplate.id,
        templateName: selectedTemplate.name,
        templateCategory: selectedTemplate.category,
        template: selectedTemplate,
        headerMediaUrl: campaignMediaUrl.trim() || undefined,
        variableValues: campaignVariables,
        ...(hasButtonFlowBindings ? { buttonFlowBindings: serializedButtonFlowBindings } : {}),
        ...(audienceMode !== 'manual' && selectedGroupId !== 'all' ? { groupId: selectedGroupId } : {}),
        recipientCount: totalTargetRecipients.length,
        status: 'ready' as const,
        scheduleData: scheduleDataPayload,
      };

      const campaignId = await createCampaign(organizationId, campaignPayload);
      if (!campaignId) throw new Error('Failed to create campaign record in database.');

      toast.showSuccess(
        'Campaign Created & Ready to Trigger!',
        `"${campaignName}" is added to your campaigns list (${totalTargetRecipients.length} recipients). Click ⚡ Trigger anytime to broadcast.`
      );

      onSuccess?.();
      onClose();
    } catch (err: any) {
      const msg = err?.message || 'Failed to save campaign.';
      setErrorMsg(msg);
      toast.showError('Save Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-neutral-900 border-t sm:border border-neutral-200 dark:border-neutral-800 rounded-t-3xl sm:rounded-3xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col h-[95vh] sm:h-[94vh] sm:max-h-[880px]">
        {/* Mobile Pull Bar Affordance */}
        <div className="sm:hidden w-12 h-1 bg-neutral-300 dark:bg-neutral-700 rounded-full mx-auto my-2 shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/70 dark:bg-neutral-800/40 shrink-0">
          <div className="flex items-center space-x-2.5 sm:space-x-3">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-neutral-900 dark:text-white text-sm sm:text-base">
                  Create Broadcast Campaign
                </h3>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  Live Preview & Direct Paste
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-[240px] sm:max-w-none">
                Official Meta Cloud API • Live Message & Button Preview • Number Paste & Groups
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Segmented Control Switcher (Setup vs Preview) */}
        <div className="md:hidden px-3 sm:px-4 py-2 bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div className="grid grid-cols-2 p-1 bg-neutral-200/80 dark:bg-neutral-900 rounded-2xl gap-1">
            <button
              type="button"
              onClick={() => setMobileActiveTab('setup')}
              className={`min-h-[44px] flex items-center justify-center space-x-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                mobileActiveTab === 'setup'
                  ? 'bg-white dark:bg-neutral-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>1. Setup & Audience</span>
              {totalTargetRecipients.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono">
                  {totalTargetRecipients.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileActiveTab('preview')}
              className={`min-h-[44px] flex items-center justify-center space-x-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                mobileActiveTab === 'preview'
                  ? 'bg-white dark:bg-neutral-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>2. WhatsApp Preview</span>
              {selectedTemplate && (
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              )}
            </button>
          </div>
        </div>

        {initialCloneCampaign && (
          <div className="mx-4 sm:mx-6 mt-3 p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/80 flex items-center justify-between text-xs text-purple-900 dark:text-purple-200 shrink-0 animate-fadeIn">
            <div className="flex items-center space-x-2.5">
              <span className="w-7 h-7 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 text-xs font-bold shadow-xs">
                🔁
              </span>
              <div>
                <p className="font-bold text-xs">Re-Campaign Clone Active</p>
                <p className="text-[11px] text-purple-700 dark:text-purple-300">
                  Template, variable values, and media attachment were cloned from <strong>"{initialCloneCampaign.name}"</strong>. Only change/paste your new recipient numbers below!
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-purple-200/60 dark:bg-purple-900/60 text-purple-900 dark:text-purple-100 font-semibold text-[10px] uppercase tracking-wider shrink-0">
              Details Cloned
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="mx-4 sm:mx-6 mt-3 p-3 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-700 dark:text-red-300 flex items-center space-x-2 shrink-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Modal Body - Responsive: Mobile Tabs / Desktop & Tablet 2 Columns Side-by-Side */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:border-neutral-800 min-h-0 overflow-hidden">
          {/* Left Column: Form & Settings (7 cols on desktop, full-width on mobile setup tab) */}
          <div className={`${mobileActiveTab === 'setup' ? 'block' : 'hidden'} md:block md:col-span-7 p-4 sm:p-5 space-y-4 overflow-y-auto`}>
            {/* Step 1: WhatsApp Sender Number & Campaign Title */}
            <div className="space-y-3.5 p-3.5 rounded-2xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 flex items-center space-x-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>1. WhatsApp Sender Number</span>
                    <span className="text-red-500">*</span>
                  </label>
                  {currentAccount?.messagingLimitLabel && (
                    <span className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-md flex items-center space-x-1">
                      <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                      <span>24h Limit: {currentAccount.messagingLimitLabel}</span>
                    </span>
                  )}
                </div>

                {availableAccounts.length > 1 ? (
                  <div className="space-y-1">
                    <select
                      value={selectedAccountId || ''}
                      onChange={(e) => handleAccountChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-neutral-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer"
                    >
                      {availableAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.displayPhoneNumber} {acc.verifiedName ? `(${acc.verifiedName})` : ''} • Limit: {acc.messagingLimitLabel || '250 / 24h'}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10.5px] text-neutral-500 dark:text-neutral-400">
                      Templates below will automatically filter to match this sender number.
                    </p>
                  </div>
                ) : currentAccount ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="font-mono font-bold text-xs text-neutral-900 dark:text-white">
                        {currentAccount.displayPhoneNumber}
                      </span>
                      {currentAccount.verifiedName && (
                        <span className="text-[11px] text-neutral-500">
                          ({currentAccount.verifiedName})
                        </span>
                      )}
                    </div>
                    <span className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Sender Connected</span>
                    </span>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
                    No WhatsApp account connected. Please connect a number first.
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Campaign Title / Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Diwali Mega Sale Offer / Urgent Payment Reminder"
                  value={campName || ''}
                  onChange={(e) => setCampName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-medium"
                />
              </div>
            </div>

            {/* Step 2: Meta Approved Template Selection (strictly filtered for the sender number) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center space-x-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-500" />
                  <span>2. Meta Approved Template</span>
                  <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] text-neutral-500 font-medium">
                    {approvedTemplates.length} approved for <strong className="font-mono text-neutral-700 dark:text-neutral-300">{currentAccount?.displayPhoneNumber || 'number'}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleSyncTemplates}
                    disabled={isSyncingTemplates}
                    title="Sync latest approved templates from Meta for this WhatsApp number"
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900 border border-emerald-200 dark:border-emerald-800 cursor-pointer disabled:opacity-50 transition-colors shadow-2xs"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncingTemplates ? 'animate-spin' : ''}`} />
                    <span>{isSyncingTemplates ? 'Syncing...' : 'Sync Meta'}</span>
                  </button>
                </div>
              </div>

              {approvedTemplates.length === 0 ? (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-xs">
                        No APPROVED WhatsApp Templates Found for {currentAccount?.displayPhoneNumber || 'this Number'}
                      </p>
                      <p className="text-[11px] mt-0.5 text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        Meta templates are linked directly to your WhatsApp Business Account (WABA). Is number ke approved templates abhi sync nahi hain. Agar aapne Meta WhatsApp Manager me templates create ya approve karwaye hain, toh niche button se sync karein:
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSyncTemplates}
                      disabled={isSyncingTemplates}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncingTemplates ? 'animate-spin' : ''}`} />
                      <span>{isSyncingTemplates ? 'Syncing Templates from Meta...' : 'Sync Templates from Meta Now'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <select
                    value={selectedTemplateId || ''}
                    onChange={(e) => {
                      setSelectedTemplateId(e.target.value);
                      setTemplateVariables({});
                      setButtonFlowBindings({});
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="">-- Choose Approved Template ({currentAccount?.displayPhoneNumber || 'Sender'}) --</option>
                    {approvedTemplates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} • {t.category} ({t.language})
                      </option>
                    ))}
                  </select>
                  <p className="text-[10.5px] text-neutral-500 dark:text-neutral-400 flex items-center space-x-1">
                    <Info className="w-3 h-3 text-neutral-400 shrink-0" />
                    <span>
                      Ye dropdown sirf <strong>{currentAccount?.displayPhoneNumber}</strong> ke Meta-approved templates hi show kar raha hai.
                    </span>
                  </p>
                </div>
              )}

              {/* Header Media: Direct PC / Device Upload or URL */}
              {hasHeaderMedia && (
                <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 space-y-3 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center space-x-1.5">
                      {headerComponent?.format === 'VIDEO' ? (
                        <Video className="w-3.5 h-3.5 text-emerald-500" />
                      ) : headerComponent?.format === 'DOCUMENT' ? (
                        <FileText className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
                      )}
                      <span>
                        Broadcast Header Media ({headerComponent?.format}) <span className="text-red-500">*</span>
                      </span>
                    </label>

                    <div className="inline-flex items-center space-x-1 p-0.5 bg-neutral-200/80 dark:bg-neutral-900 rounded-xl text-xs font-semibold self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setCampaignMediaSourceMode('upload')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center space-x-1 cursor-pointer ${
                          campaignMediaSourceMode === 'upload'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                        }`}
                      >
                        <HardDrive className="w-3 h-3" />
                        <span>💻 Upload from PC</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCampaignMediaSourceMode('url')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center space-x-1 cursor-pointer ${
                          campaignMediaSourceMode === 'url'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                        }`}
                      >
                        <LinkIcon className="w-3 h-3" />
                        <span>🔗 URL</span>
                      </button>
                    </div>
                  </div>

                  {/* Mode A: Upload from PC / Device */}
                  {campaignMediaSourceMode === 'upload' && (
                    <div className="space-y-2">
                      <input
                        ref={campaignFileInputRef}
                        type="file"
                        className="hidden"
                        accept={
                          headerComponent?.format === 'IMAGE'
                            ? 'image/jpeg,image/png,image/webp'
                            : headerComponent?.format === 'VIDEO'
                            ? 'video/mp4,video/3gpp'
                            : 'application/pdf,.pdf'
                        }
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleCampaignFileSelected(file);
                        }}
                      />

                      {uploadedCampaignMedia || campaignMediaUrl ? (
                        <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-between gap-3 animate-fadeIn">
                          <div className="flex items-center space-x-3 overflow-hidden">
                            {(!headerComponent || headerComponent?.format === 'IMAGE') && (
                              !bannerThumbError && (campaignMediaPreviewUrl || uploadedCampaignMedia?.url || campaignMediaUrl) ? (
                                <img
                                  src={campaignMediaPreviewUrl || uploadedCampaignMedia?.url || campaignMediaUrl}
                                  alt="Banner"
                                  className="w-12 h-12 rounded-lg object-cover border border-emerald-300 dark:border-emerald-700 shrink-0"
                                  onError={() => setBannerThumbError(true)}
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                  <ImageIcon className="w-5 h-5" />
                                </div>
                              )
                            )}
                            {headerComponent?.format === 'VIDEO' && (
                              <div className="w-12 h-12 rounded-lg bg-neutral-900 text-white flex items-center justify-center shrink-0">
                                <Video className="w-6 h-6 text-emerald-400" />
                              </div>
                            )}
                            {headerComponent?.format === 'DOCUMENT' && (
                              <div className="w-12 h-12 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-500 flex items-center justify-center shrink-0 border border-red-200 dark:border-red-800">
                                <FileText className="w-6 h-6" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                                {uploadedCampaignMedia?.originalName ||
                                  campaignMediaUrl.split('/').pop()?.split('?')[0] ||
                                  'Campaign Media Attachment'}
                              </p>
                              <div className="flex items-center space-x-2 text-[10px] text-neutral-500 dark:text-neutral-400">
                                {uploadedCampaignMedia?.size ? (
                                  <>
                                    <span>{(uploadedCampaignMedia.size / 1024).toFixed(1)} KB</span>
                                    <span>&bull;</span>
                                  </>
                                ) : null}
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center space-x-0.5">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>
                                    {initialCloneCampaign ? 'Cloned Media Attached' : 'Ready to Broadcast'}
                                  </span>
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => campaignFileInputRef.current?.click()}
                              className="px-2 py-1 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-white dark:bg-neutral-800 hover:bg-neutral-100 border border-neutral-200 dark:border-neutral-700 cursor-pointer"
                            >
                              Replace
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setUploadedCampaignMedia(null);
                                setCampaignMediaUrl('');
                                setCampaignMediaPreviewUrl('');
                                setUploadCampaignError(null);
                                if (campaignFileInputRef.current) campaignFileInputRef.current.value = '';
                              }}
                              className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDraggingCampaign(true);
                          }}
                          onDragLeave={() => setIsDraggingCampaign(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setIsDraggingCampaign(false);
                            const file = e.dataTransfer.files?.[0];
                            if (file) handleCampaignFileSelected(file);
                          }}
                          onClick={() => campaignFileInputRef.current?.click()}
                          className={`p-5 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center space-y-1.5 text-center ${
                            isDraggingCampaign
                              ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                              : 'border-neutral-300 dark:border-neutral-700 hover:border-emerald-500 hover:bg-white dark:hover:bg-neutral-800'
                          }`}
                        >
                          {isUploadingCampaignMedia ? (
                            <div className="flex flex-col items-center space-y-2 text-emerald-600">
                              <Loader2 className="w-6 h-6 animate-spin" />
                              <span className="text-xs font-bold">Uploading from your device...</span>
                            </div>
                          ) : (
                            <>
                              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <UploadCloud className="w-5 h-5" />
                              </div>
                              <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                                Click or drag &amp; drop {headerComponent?.format?.toLowerCase() || 'file'} from your PC
                              </p>
                              <p className="text-[10px] text-neutral-500">
                                {headerComponent?.format === 'IMAGE' && 'JPG, PNG, WEBP (Max 5MB)'}
                                {headerComponent?.format === 'VIDEO' && 'MP4, 3GP (Max 16MB)'}
                                {headerComponent?.format === 'DOCUMENT' && 'PDF Documents (Max 25MB)'}
                              </p>
                            </>
                          )}
                        </div>
                      )}

                      {uploadCampaignError && (
                        <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{uploadCampaignError}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Mode B: Media URL Link */}
                  {campaignMediaSourceMode === 'url' && (
                    <div className="space-y-1">
                      <input
                        type="url"
                        placeholder="https://example.com/banner.jpg or https://example.com/video.mp4"
                        value={campaignMediaUrl || ''}
                        onChange={(e) => setCampaignMediaUrl(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-xs text-neutral-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                      <p className="text-[10px] text-neutral-500">
                        Direct public URL to the media file for this broadcast header.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Dynamic Variables Inputs with Unified Top Formatting + Emoji + Variable Toolbar */}
              {requiredVariables.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40 space-y-2.5 animate-fadeIn">
                  <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs text-emerald-800 dark:text-emerald-300 font-semibold">
                    <span className="flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Template Variable Inputs</span>
                    </span>
                    {effectiveActiveVarKey && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                        Active Box: {`{{${effectiveActiveVarKey}}}`}
                      </span>
                    )}
                  </div>

                  {/* Single Shared Top Toolbar: Bold, Italic, Strike, Code, Emoji + Single + Variable Dropdown */}
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-neutral-900 overflow-hidden shadow-2xs">
                    <div className="px-2 py-1.5 flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center space-x-0.5">
                        {([
                          { icon: Bold, styleKey: 'bold' as UnicodeStyleKey, title: 'Bold (No * symbols — works in WhatsApp Templates!)' },
                          { icon: Italic, styleKey: 'italic' as UnicodeStyleKey, title: 'Italic (No _ symbols — works in WhatsApp Templates!)' },
                          { icon: Strikethrough, styleKey: 'strike' as UnicodeStyleKey, title: 'Strikethrough (No ~ symbols — works in WhatsApp Templates!)' },
                          { icon: Code, styleKey: 'mono' as UnicodeStyleKey, title: 'Monospace (No ` symbols — works in WhatsApp Templates!)' },
                        ]).map(({ icon: IconComp, styleKey, title }) => (
                          <button
                            key={styleKey}
                            type="button"
                            title={title}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleFormatActiveVariable(styleKey)}
                            className="p-1.5 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-emerald-50 dark:hover:bg-neutral-800 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                          >
                            <IconComp className="w-3.5 h-3.5" />
                          </button>
                        ))}
                        <button
                          type="button"
                          title="Insert Emoji into Active Variable Box"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setShowVarEmojiPicker((prev) => !prev)}
                          className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                            showVarEmojiPicker
                              ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                              : 'text-neutral-600 dark:text-neutral-300 hover:bg-emerald-50 dark:hover:bg-neutral-800 hover:text-emerald-700 dark:hover:text-emerald-300'
                          }`}
                        >
                          <Smile className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <select
                        aria-label={`Insert dynamic variable into {{${effectiveActiveVarKey}}}`}
                        value=""
                        onChange={(e) => {
                          const token = e.target.value;
                          if (!token) return;
                          handleInsertIntoActiveVariable(token);
                        }}
                        className="max-w-[175px] px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-neutral-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                      >
                        <option value="">+ Select Variable</option>
                        {CAMPAIGN_DYNAMIC_VARIABLES.map((dv) => (
                          <option key={dv.key} value={dv.token}>
                            {dv.key} ({dv.label})
                          </option>
                        ))}
                      </select>
                    </div>

                    {showVarEmojiPicker && (
                      <div className="px-2 py-1.5 bg-neutral-50 dark:bg-neutral-900/90 border-t border-emerald-200/70 dark:border-emerald-800/50 flex flex-wrap gap-1">
                        {WHATSAPP_QUICK_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              handleInsertIntoActiveVariable(em);
                              setShowVarEmojiPicker(false);
                            }}
                            className="w-6 h-6 rounded hover:bg-emerald-100 dark:hover:bg-neutral-700 flex items-center justify-center text-sm cursor-pointer"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {requiredVariables.map((v) => {
                      const val = templateVariables[v] || '';
                      const isActive = effectiveActiveVarKey === v;
                      const showLiveStrip = /\{\{[^}]+\}\}/.test(val) || /[*_~`]/.test(val);
                      const resolvedForStrip = showLiveStrip ? resolveCampaignTemplateParam(val, previewSampleCtx) : '';

                      return (
                        <div key={v} className="space-y-1">
                          <label className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center justify-between">
                            <span>Variable {`{{${v}}}`}</span>
                            {isActive && (
                              <span className="text-[9.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                                Selected
                              </span>
                            )}
                          </label>
                          <div
                            className={`rounded-xl border bg-white dark:bg-neutral-900 overflow-hidden transition-all ${
                              isActive
                                ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                                : 'border-neutral-300 dark:border-neutral-600'
                            }`}
                          >
                            <input
                              ref={(el) => {
                                varInputRefs.current[v] = el;
                              }}
                              type="text"
                              placeholder={
                                v === '1'
                                  ? 'e.g. {{profilename}} or Customer Name'
                                  : v === '2'
                                  ? 'e.g. {{current_date}} or Flat 30% OFF'
                                  : v === '3'
                                  ? 'e.g. {{greeting}} or ORD-10924'
                                  : `Value or {{variable}} for {{${v}}}`
                              }
                              value={val}
                              onFocus={(e) => {
                                setActiveVariableKey(v);
                                varSelectionRef.current[v] = {
                                  start: e.currentTarget.selectionStart ?? val.length,
                                  end: e.currentTarget.selectionEnd ?? val.length,
                                };
                              }}
                              onClick={(e) => {
                                setActiveVariableKey(v);
                                varSelectionRef.current[v] = {
                                  start: e.currentTarget.selectionStart ?? val.length,
                                  end: e.currentTarget.selectionEnd ?? val.length,
                                };
                              }}
                              onKeyUp={(e) => {
                                varSelectionRef.current[v] = {
                                  start: e.currentTarget.selectionStart ?? val.length,
                                  end: e.currentTarget.selectionEnd ?? val.length,
                                };
                              }}
                              onSelect={(e) => {
                                varSelectionRef.current[v] = {
                                  start: e.currentTarget.selectionStart ?? val.length,
                                  end: e.currentTarget.selectionEnd ?? val.length,
                                };
                              }}
                              onChange={(e) => {
                                const nextVal = e.target.value;
                                setActiveVariableKey(v);
                                setTemplateVariables({ ...templateVariables, [v]: nextVal });
                                varSelectionRef.current[v] = {
                                  start: e.target.selectionStart ?? nextVal.length,
                                  end: e.target.selectionEnd ?? nextVal.length,
                                };
                              }}
                              className="w-full px-3 py-1.5 bg-transparent text-xs text-neutral-900 dark:text-white focus:outline-hidden"
                            />
                            {showLiveStrip && (
                              <div className="px-3 py-1 bg-neutral-50/90 dark:bg-neutral-800/70 border-t border-neutral-200/70 dark:border-neutral-700/70 text-[11px] text-neutral-700 dark:text-neutral-200 truncate">
                                <span className="text-[9.5px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400 mr-1.5">
                                  Live:
                                </span>
                                {resolvedForStrip}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Smart Template Quick-Reply Button -> Chatbot Flow Binding (Per-Campaign Product Isolation) */}
              {(() => {
                const rawButtons = Array.isArray(buttonsComponent?.buttons) ? buttonsComponent.buttons : [];
                const quickReplyEntries = rawButtons
                  .map((btn: any, idx: number) => ({ btn, idx }))
                  .filter(({ btn }) => String(btn?.type || '').toUpperCase() === 'QUICK_REPLY');
                if (quickReplyEntries.length === 0) return null;

                return (
                  <div className="p-3.5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/25 border border-violet-200 dark:border-violet-800/60 space-y-2.5 animate-fadeIn">
                    <div className="flex items-center justify-between flex-wrap gap-1.5">
                      <span className="text-xs font-bold text-violet-900 dark:text-violet-200 flex items-center space-x-1.5">
                        <Bot className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                        <span>Link Template Button → Chatbot Flow</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300">
                        Advance • Zero Mix-up
                      </span>
                    </div>

                    <p className="text-[11px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      Same template button (e.g. <strong>CATALOGUE</strong>) ko multiple campaigns me alag-alag Chatbot Flow se link karein — 2x4 campaign par click karne par sirf 2x4 PDFs jayengi, aur 2x2 campaign par sirf 2x2 PDFs!
                    </p>

                    <div className="space-y-2">
                      {quickReplyEntries.map(({ btn, idx }) => {
                        const selectedFlowId = buttonFlowBindings[idx] || '';
                        return (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-white dark:bg-neutral-900/80 border border-violet-200/80 dark:border-violet-800/60 flex flex-col sm:flex-row sm:items-center gap-2"
                          >
                            <div className="flex items-center space-x-2 sm:w-44 shrink-0">
                              <span className="px-2 py-1 rounded-lg bg-violet-100 dark:bg-violet-950/70 text-violet-800 dark:text-violet-300 font-bold text-[11px] truncate max-w-[165px]">
                                🔘 {btn.text || `Button ${idx + 1}`}
                              </span>
                            </div>
                            <select
                              value={selectedFlowId}
                              onChange={(e) => {
                                const val = e.target.value;
                                setButtonFlowBindings((prev) => {
                                  const next = { ...prev };
                                  if (!val) {
                                    delete next[idx];
                                  } else {
                                    next[idx] = val;
                                  }
                                  return next;
                                });
                              }}
                              className="flex-1 px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white font-medium cursor-pointer focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                            >
                              <option value="">⚡ Default (Auto-match by Keyword / Flow Name)</option>
                              {availableBotFlowsForAccount.map((flow) => (
                                <option key={flow.id} value={flow.id}>
                                  🤖 {flow.name}
                                  {flow.triggerCondition === 'campaign_button' ? ' [Campaign Button]' : ''}
                                  {flow.steps?.length ? ` (${flow.steps.length} step${flow.steps.length > 1 ? 's' : ''})` : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>

                    {availableBotFlowsForAccount.length === 0 && (
                      <p className="text-[10.5px] text-amber-700 dark:text-amber-300">
                        Abhi is WhatsApp number ke liye koi Active Chatbot Flow nahi mila. Bot &amp; Automations page me jaakar flow banayein aur ON rakhein.
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Step 3: Audience Selection (Groups / Manual Paste / Both) */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center space-x-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-500" />
                  <span>3. Audience & Recipients Target</span>
                  <span className="text-red-500">*</span>
                </label>

                <div className="grid grid-cols-3 gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-2xl text-xs w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setAudienceMode('group')}
                    className={`min-h-[42px] sm:min-h-[36px] px-3 py-1.5 rounded-xl font-bold text-center transition-all cursor-pointer ${
                      audienceMode === 'group'
                        ? 'bg-white dark:bg-neutral-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-neutral-500 hover:text-neutral-700'
                    }`}
                  >
                    Groups
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudienceMode('manual')}
                    className={`min-h-[42px] sm:min-h-[36px] px-3 py-1.5 rounded-xl font-bold text-center transition-all cursor-pointer ${
                      audienceMode === 'manual'
                        ? 'bg-white dark:bg-neutral-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-neutral-500 hover:text-neutral-700'
                    }`}
                  >
                    Paste
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudienceMode('both')}
                    className={`min-h-[42px] sm:min-h-[36px] px-3 py-1.5 rounded-xl font-bold text-center transition-all cursor-pointer ${
                      audienceMode === 'both'
                        ? 'bg-white dark:bg-neutral-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-neutral-500 hover:text-neutral-700'
                    }`}
                  >
                    Both
                  </button>
                </div>
              </div>

              {/* Group Selector */}
              {(audienceMode === 'group' || audienceMode === 'both') && (
                <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 space-y-2">
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Select Contact Group (Opted-in Contacts)
                  </label>
                  <select
                    value={selectedGroupId || ''}
                    onChange={(e) => setSelectedGroupId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm sm:text-xs text-neutral-900 dark:text-white cursor-pointer focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="all">
                      All Opted-in Contacts ({contacts.filter((c) => c.optInStatus === 'opted_in').length})
                    </option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.name}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-neutral-500">
                    Group matched: <strong>{groupRecipients.length}</strong> opted-in WhatsApp contacts.
                  </p>
                </div>
              )}

              {/* Manual Numbers Paste Area */}
              {(audienceMode === 'manual' || audienceMode === 'both') && (
                <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center space-x-1.5">
                      <ClipboardPaste className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Paste Mobile Numbers (Excel / Comma / Line-by-Line)</span>
                    </label>
                    <div className="flex items-center space-x-1 text-[11px]">
                      <span className="text-neutral-400">Default Code:</span>
                      <input
                        type="text"
                        value={defaultCountryCode || '+91'}
                        onChange={(e) => setDefaultCountryCode(e.target.value)}
                        placeholder="91"
                        className="w-10 px-1 py-0.5 rounded border border-neutral-300 dark:border-neutral-700 text-center font-mono text-[10px]"
                      />
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    value={manualNumbersText || ''}
                    onChange={(e) => setManualNumbersText(e.target.value)}
                    placeholder="Enter or paste numbers:
9974428034
+91 9876543210
Rahul: 919974428034
+1 415 555 2671, Aniket: 9974428034"
                    className="w-full min-h-[110px] p-3 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-sm sm:text-xs font-mono text-neutral-900 dark:text-white placeholder-neutral-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-500">
                      Valid numbers detected: <strong>{parsedManualRecipients.length}</strong>
                    </span>
                    {parsedManualRecipients.length > 0 && (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        ✓ Duplicates filtered automatically
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Total Audience Summary Badge */}
              <div className="p-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-between text-xs">
                <span className="text-neutral-600 dark:text-neutral-300 font-medium">
                  Total Broadcast Audience Target:
                </span>
                <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                  {totalTargetRecipients.length} unique recipients
                </span>
              </div>

              {totalTargetRecipients.some((r: any) => r.customFields && Object.keys(r.customFields).length > 0) && (
                <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/80 text-[11px] text-purple-900 dark:text-purple-200 flex items-center space-x-2 animate-fadeIn">
                  <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span>
                    <strong>Personalized Excel Variables Active:</strong> Contacts have individualized row variables (var1, var2, amount...) which will automatically map into template parameters for each recipient!
                  </span>
                </div>
              )}
            </div>

            {/* Step 4: Broadcast Delivery Timing - Send Immediately vs Schedule Campaign */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-500" />
                  <span>4. Broadcast Delivery Timing</span>
                </label>
                <span className="text-[11px] text-neutral-500">
                  {scheduleMode === 'immediate' ? 'Instant dispatch' : 'Automated schedule'}
                </span>
              </div>

              {/* Delivery Mode Toggle Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setScheduleMode('immediate')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start space-x-3 ${
                    scheduleMode === 'immediate'
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-emerald-500 text-emerald-900 dark:text-emerald-100 shadow-xs'
                      : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      scheduleMode === 'immediate'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-100 dark:bg-neutral-700 text-neutral-500'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-xs font-bold">Broadcast Now</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300">
                        INSTANT
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Dispatches immediately to all {totalTargetRecipients.length} recipients via Meta API.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setScheduleMode('schedule');
                    if (!scheduledDateTime) {
                      setScheduledDateTime(getQuickPresetTime(60));
                    }
                  }}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start space-x-3 ${
                    scheduleMode === 'schedule'
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 ring-1 ring-amber-500 text-amber-900 dark:text-amber-100 shadow-xs'
                      : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      scheduleMode === 'schedule'
                        ? 'bg-amber-600 text-white'
                        : 'bg-neutral-100 dark:bg-neutral-700 text-neutral-500'
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-xs font-bold">Schedule for Later</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-300">
                        BROADCAST LATER
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Pick a future date & time. Our background scheduler triggers it automatically.
                    </p>
                  </div>
                </button>
              </div>

              {/* Schedule Details Config Box */}
              {scheduleMode === 'schedule' && (
                <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-3.5 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center space-x-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-600" />
                      <span>Choose Broadcast Date & Time</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 bg-amber-100/80 dark:bg-amber-900/40 px-2 py-0.5 rounded-lg font-mono">
                      Timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <input
                      type="datetime-local"
                      value={scheduledDateTime || ''}
                      min={formatLocalDateTimeInput(new Date())}
                      onChange={(e) => setScheduledDateTime(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-neutral-900 text-sm sm:text-xs font-semibold text-neutral-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                    />

                    {/* Quick Preset Shortcut Buttons */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                        ⚡ Quick Time Presets:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setScheduledDateTime(getQuickPresetTime(15))}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                        >
                          +15 Mins
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduledDateTime(getQuickPresetTime(30))}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                        >
                          +30 Mins
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduledDateTime(getQuickPresetTime(60))}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                        >
                          +1 Hour
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduledDateTime(getQuickPresetTime(180))}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                        >
                          +3 Hours
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduledDateTime(getTomorrowPresetTime(9, 0))}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                        >
                          🌅 Tomorrow 09:00 AM
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduledDateTime(getTomorrowPresetTime(18, 0))}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                        >
                          🌆 Tomorrow 06:00 PM
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Relative Schedule Info & System Assurance */}
                  {scheduledDateTime && (
                    <div className="p-2.5 rounded-xl bg-white/90 dark:bg-neutral-900/80 border border-amber-200 dark:border-amber-900/50 space-y-1 text-xs">
                      <div className="flex items-center justify-between font-semibold text-amber-900 dark:text-amber-200">
                        <span className="flex items-center space-x-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Queued Schedule:</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-300 font-bold text-[11px]">
                          {getRelativeScheduleText(scheduledDateTime)}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                        Scheduled for: <strong>{new Date(scheduledDateTime).toLocaleString()}</strong>
                      </p>
                      <p className="text-[10px] text-neutral-500 dark:text-neutral-400 pt-0.5">
                        ⚡ Background Cloud Engine automatically broadcasts this at your scheduled time without needing your browser tab open.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 5: Quick Single Test Send */}
            <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-700 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>5. Test Broadcast (Send to Yourself First)</span>
              </span>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="+91 9974428034"
                  value={testPhone || ''}
                  onChange={(e) => setTestPhone(e.target.value)}
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-sm sm:text-xs text-neutral-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleSendTestMessage}
                  disabled={testSending || !selectedTemplate || !testPhone.trim()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-white font-bold text-xs flex items-center justify-center space-x-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {testSending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Test</span>
                    </>
                  )}
                </button>
              </div>

              {testStatus && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  {testStatus}
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Live WhatsApp Mobile Preview (5 cols) - Shown side-by-side on desktop/tablet, or when active tab is preview on mobile */}
          <div className={`${mobileActiveTab === 'preview' ? 'flex' : 'hidden'} md:flex md:col-span-5 p-4 bg-neutral-100/70 dark:bg-neutral-950/50 flex-col items-center justify-start overflow-y-auto space-y-3`}>
            {/* Mobile Header in Preview tab */}
            <div className="md:hidden w-full flex items-center justify-between pb-1 shrink-0">
              <button
                type="button"
                onClick={() => setMobileActiveTab('setup')}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-800 text-xs font-bold text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 shadow-2xs cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>← Back to Setup</span>
              </button>
              <span className="text-[11px] font-semibold text-neutral-500">Live Bubble View</span>
            </div>

            <div className="w-full flex items-center justify-between text-xs shrink-0">
              <span className="font-bold uppercase tracking-wider text-neutral-500 flex items-center space-x-1.5 text-[11px]">
                <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
                <span>Live WhatsApp Screen</span>
              </span>
              {selectedTemplate && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-medium">
                  {selectedTemplate.language || 'en'} • {selectedTemplate.category}
                </span>
              )}
            </div>

            {/* WhatsApp Phone Mockup - Scaled with taller height to show full bubble and uncropped media */}
            <div className="w-full max-w-[340px] rounded-[32px] bg-neutral-900 p-2.5 shadow-2xl border-4 border-neutral-800 relative flex flex-col shrink-0">
              {/* Phone Camera Notch */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-16 h-3 bg-neutral-800 rounded-full z-20 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-neutral-900" />
              </div>

              {/* Phone Screen Container - Taller height so full message & uncropped poster are visible */}
              <div className="w-full rounded-[24px] overflow-hidden bg-[#E5DDD5] dark:bg-[#0b141a] flex flex-col h-[520px] sm:h-[580px] relative text-neutral-900 dark:text-neutral-100 shadow-inner">
                {/* WhatsApp Chat Header */}
                <div className="bg-[#008069] dark:bg-[#1f2c34] text-white px-3 py-2 pt-4 flex items-center space-x-2 shadow-xs z-10 shrink-0">
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                    {currentAccount?.verifiedName?.[0] || 'W'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-bold truncate leading-tight">
                      {currentAccount?.verifiedName || currentAccount?.displayPhoneNumber || 'CloudWABA Official'}
                    </p>
                    <p className="text-[9px] text-emerald-100 truncate opacity-90 leading-tight">
                      {currentAccount?.displayPhoneNumber || 'Official WhatsApp Business'}
                    </p>
                  </div>
                </div>

                {/* WhatsApp Chat Wallpaper & Message Bubble Area */}
                <div className="flex-1 p-2.5 flex flex-col justify-start overflow-y-auto space-y-2">
                  {selectedTemplate ? (
                    <div className="w-full bg-white dark:bg-[#1f2c34] rounded-2xl rounded-tl-xs p-2.5 shadow-md space-y-1.5 text-xs border border-black/5 dark:border-white/5 animate-fadeIn">
                      {/* Header (Media / Text) */}
                      {(headerComponent || campaignMediaPreviewUrl || campaignMediaUrl) && (
                        <div className="rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800/80">
                          {(!headerComponent || headerComponent.format === 'IMAGE') && (
                            (() => {
                              const rawImgUrl =
                                campaignMediaPreviewUrl ||
                                uploadedCampaignMedia?.url ||
                                uploadedCampaignMedia?.fullUrl ||
                                campaignMediaUrl ||
                                headerComponent?.example?.header_handle?.[0] ||
                                '';

                              let safeImgSrc = rawImgUrl;
                              const trimmedImg = String(rawImgUrl || '').trim();
                              const enrichProxy = (proxyStr: string) => {
                                const [b, q = ''] = proxyStr.split('?');
                                const p = new URLSearchParams(q);
                                if (currentAccount?.phoneNumberId && !p.get('phoneNumberId')) {
                                  p.set('phoneNumberId', currentAccount.phoneNumberId);
                                }
                                if (organizationId && !p.get('orgId')) {
                                  p.set('orgId', organizationId);
                                }
                                if (currentAccount?.id && !p.get('accountId')) {
                                  p.set('accountId', currentAccount.id);
                                }
                                if (currentAccount?.customToken && !p.get('token')) {
                                  p.set('token', currentAccount.customToken);
                                }
                                return `${b}?${p.toString()}`;
                              };

                              if (/^\d+$/.test(trimmedImg)) {
                                safeImgSrc = enrichProxy(`/api/meta/media-proxy?mediaId=${encodeURIComponent(trimmedImg)}`);
                              } else if (trimmedImg.includes('/api/meta/media-proxy')) {
                                safeImgSrc = enrichProxy(trimmedImg);
                              } else if (trimmedImg.includes('lookaside.fbsbx.com') || trimmedImg.includes('scontent.whatsapp.net')) {
                                safeImgSrc = enrichProxy(`/api/meta/media-proxy?url=${encodeURIComponent(trimmedImg)}`);
                              } else if (!trimmedImg || trimmedImg.startsWith('4:') || /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(trimmedImg)) {
                                safeImgSrc = '';
                              }

                              return safeImgSrc && !phonePreviewImgError ? (
                                <div className="w-full rounded-xl overflow-hidden bg-neutral-900/5 dark:bg-white/5 flex items-center justify-center p-0.5">
                                  <img
                                    src={safeImgSrc}
                                    alt="Header preview"
                                    className="w-full max-h-64 object-contain rounded-lg shadow-2xs"
                                    onError={() => setPhonePreviewImgError(true)}
                                  />
                                </div>
                              ) : (
                                <div className="h-24 flex flex-col items-center justify-center text-neutral-400 space-y-1">
                                  <ImageIcon className="w-6 h-6 text-emerald-500" />
                                  <span className="text-[10px] font-medium">
                                    {uploadedCampaignMedia?.originalName || 'Header Image Banner'}
                                  </span>
                                </div>
                              );
                            })()
                          )}
                          {headerComponent.format === 'VIDEO' && (
                            (campaignMediaPreviewUrl || campaignMediaUrl) ? (
                              <div className="w-full rounded-xl overflow-hidden bg-black flex items-center justify-center">
                                <video
                                  src={campaignMediaPreviewUrl || campaignMediaUrl}
                                  className="w-full max-h-56 object-contain rounded-lg"
                                  controls={false}
                                  autoPlay
                                  muted
                                  loop
                                />
                              </div>
                            ) : (
                              <div className="h-24 flex flex-col items-center justify-center text-neutral-400 space-y-1">
                                <Video className="w-6 h-6 text-emerald-500" />
                                <span className="text-[10px] font-medium">Video Header</span>
                              </div>
                            )
                          )}
                          {headerComponent.format === 'DOCUMENT' && (
                            <div className="p-2 flex items-center justify-between text-neutral-700 dark:text-neutral-200 bg-neutral-50 dark:bg-neutral-800/80 rounded-xl border border-neutral-200 dark:border-neutral-700">
                              <div className="flex items-center space-x-2 truncate">
                                <FileCheck className="w-4 h-4 text-red-500 shrink-0" />
                                <span className="text-[10px] font-medium truncate">
                                  {uploadedCampaignMedia?.originalName ||
                                    (campaignMediaUrl ? campaignMediaUrl.split('/').pop()?.split('?')[0] : 'Document / PDF File')}
                                </span>
                              </div>
                              <span className="text-[9px] font-mono uppercase bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 px-1.5 py-0.5 rounded font-bold shrink-0">
                                PDF
                              </span>
                            </div>
                          )}
                          {headerComponent.format === 'TEXT' && (
                            <p className="font-bold text-[11px] p-1 text-neutral-900 dark:text-white">
                              {renderWhatsAppText(headerComponent.text)}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Body Message */}
                      <p className="text-[11px] leading-relaxed whitespace-pre-wrap text-neutral-800 dark:text-neutral-200">
                        {renderWhatsAppText(previewBodyText)}
                      </p>

                      {/* Footer */}
                      {footerComponent?.text && (
                        <p className="text-[9px] text-neutral-400 border-t border-neutral-100 dark:border-neutral-800 pt-1">
                          {renderWhatsAppText(footerComponent.text)}
                        </p>
                      )}

                      {/* Time & Tick */}
                      <div className="flex items-center justify-end space-x-1 text-[8px] text-neutral-400 pt-0.5">
                        <span>10:45 AM</span>
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500" />
                      </div>

                      {/* Template Interactive Buttons */}
                      {buttonsComponent?.buttons && buttonsComponent.buttons.length > 0 && (
                        <div className="border-t border-neutral-100 dark:border-neutral-800/80 pt-1.5 space-y-1">
                          {buttonsComponent.buttons.map((btn: any, idx: number) => (
                            <div
                              key={idx}
                              className="py-1 px-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 text-[#00a884] dark:text-[#00a884] font-medium text-[10px] text-center flex items-center justify-center space-x-1.5 shadow-2xs border border-neutral-200/50 dark:border-neutral-700/50"
                            >
                              {btn.type === 'PHONE_NUMBER' ? (
                                <PhoneCall className="w-2.5 h-2.5" />
                              ) : btn.type === 'URL' ? (
                                <ExternalLink className="w-2.5 h-2.5" />
                              ) : (
                                <ChevronRight className="w-2.5 h-2.5" />
                              )}
                              <span>{btn.text}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center p-5 bg-white/70 dark:bg-neutral-900/70 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 space-y-2 my-auto">
                      <HelpCircle className="w-7 h-7 text-neutral-400 mx-auto" />
                      <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        No Template Selected
                      </p>
                      <p className="text-[10px] text-neutral-500">
                        Select an approved template from step 2 to preview message & buttons.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <p className="text-[10px] text-neutral-400 text-center shrink-0">
              Live WhatsApp recipient screen • Header, text & buttons
            </p>
          </div>
        </div>

        {/* Footer Actions - Responsive: Mobile Sticky Touch-Friendly Bar */}
        <div className="p-3.5 sm:px-6 sm:py-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/90 dark:bg-neutral-800/90 backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center justify-between sm:justify-start text-xs text-neutral-600 dark:text-neutral-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center space-x-1.5 font-medium">
                <Info className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Target:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                  {totalTargetRecipients.length} recipients
                </strong>
              </span>

              {currentAccount && (
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-neutral-200/80 dark:bg-neutral-700/70 text-neutral-700 dark:text-neutral-300">
                  <Zap className="w-3 h-3 text-amber-500" />
                  <span>24h Limit: {currentAccount.messagingLimitLabel || '250 / 24h'}</span>
                </span>
              )}
            </div>

            {/* Quick Preview jump link on mobile */}
            {mobileActiveTab === 'setup' && (
              <button
                type="button"
                onClick={() => setMobileActiveTab('preview')}
                className="lg:hidden text-xs text-emerald-600 dark:text-emerald-400 font-bold underline flex items-center space-x-0.5 cursor-pointer"
              >
                <span>Preview</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] sm:min-h-[38px] px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 font-bold text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>

            {/* Left Button: Launch & Trigger Now */}
            <button
              type="button"
              onClick={handleLaunchCampaign}
              disabled={submitting || !selectedTemplate || totalTargetRecipients.length === 0}
              className={`min-h-[40px] sm:min-h-[38px] px-4 py-2 rounded-xl active:scale-[0.98] border font-bold text-xs flex items-center justify-center space-x-2 disabled:opacity-50 transition-all cursor-pointer shadow-xs ${
                scheduleMode === 'schedule'
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20 border-transparent'
                  : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700/80'
              }`}
              title={scheduleMode === 'schedule' ? 'Schedule broadcast to dispatch at chosen date/time' : 'Directly trigger and dispatch to all recipients immediately'}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-neutral-600 dark:text-neutral-300" />
                  <span>{scheduleMode === 'schedule' ? 'Scheduling...' : 'Launching...'}</span>
                </>
              ) : scheduleMode === 'schedule' ? (
                <>
                  <Clock className="w-4 h-4 text-white" />
                  <span>Schedule Broadcast ({totalTargetRecipients.length})</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span>⚡ Launch &amp; Trigger Now ({totalTargetRecipients.length})</span>
                </>
              )}
            </button>

            {/* Right Button: Save to List (Trigger Later) with Green Highlight */}
            {scheduleMode !== 'schedule' && (
              <button
                type="button"
                onClick={handleSaveAsReady}
                disabled={submitting || !selectedTemplate || totalTargetRecipients.length === 0}
                className="min-h-[40px] sm:min-h-[38px] px-5 py-2 rounded-xl active:scale-[0.98] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center space-x-2 disabled:opacity-50 transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
                title="Save campaign to list as Ready; trigger broadcast anytime from campaign list"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Saving to List...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 fill-white text-white" />
                    <span>Save to List (Trigger Later)</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
