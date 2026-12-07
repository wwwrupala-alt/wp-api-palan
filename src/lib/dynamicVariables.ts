import {
  applyUnicodeStyleFlags,
  convertMarkdownToUnicodeStyles,
  detectUnicodeStyleFlags,
  stripUnicodeStyle,
} from './unicodeStyle.ts';

export interface DynamicVariableOption {
  key: string;
  token: string;
  label: string;
  sample: string;
}

export const CHATBOT_DYNAMIC_VARIABLES: DynamicVariableOption[] = [
  { key: 'profilename', token: '{{profilename}}', label: 'profilename — Customer WhatsApp Name', sample: 'Rajesh Patel' },
  { key: 'first_name', token: '{{first_name}}', label: 'first_name — Customer First Name', sample: 'Rajesh' },
  { key: 'sender_number', token: '{{sender_number}}', label: 'sender_number — Customer Mobile Number', sample: '+91 9876543210' },
  { key: 'greeting', token: '{{greeting}}', label: 'greeting — Good Morning / Afternoon / Evening', sample: 'Good Morning' },
  { key: 'current_date', token: '{{current_date}}', label: 'current_date — Today Date (DD-MM-YYYY)', sample: '07-12-2026' },
  { key: 'current_time', token: '{{current_time}}', label: 'current_time — Current Time (IST)', sample: '11:45 AM' },
  { key: 'current_today', token: '{{current_today}}', label: 'current_today — Today Day (Monday...)', sample: 'Monday' },
  { key: 'received_at', token: '{{received_at}}', label: 'received_at — Message Received Date & Time', sample: '07-12-2026, 11:45 AM' },
  { key: 'business_name', token: '{{business_name}}', label: 'business_name — Your Business Name', sample: 'Laxtone Ceramic' },
  { key: 'business_number', token: '{{business_number}}', label: 'business_number — Your Business Number', sample: '+91 9099268044' },
  { key: 'wabaid', token: '{{wabaid}}', label: 'wabaid — WhatsApp WABA ID', sample: '1049283746501' },
  { key: 'user_message', token: '{{user_message}}', label: 'user_message — Customer Reply / Button Text', sample: 'CATALOGUE' },
  { key: 'flow_name', token: '{{flow_name}}', label: 'flow_name — Chatbot Flow Name', sample: 'CATALOGUE' },
  { key: 'TemplateName', token: '{{TemplateName}}', label: 'TemplateName — Last Campaign Template Name', sample: 'catalogue_promo' },
  { key: 'campaign_name', token: '{{campaign_name}}', label: 'campaign_name — Last Campaign Name', sample: '600x1200 Launch' },
];

export const CAMPAIGN_DYNAMIC_VARIABLES: DynamicVariableOption[] = [
  { key: 'profilename', token: '{{profilename}}', label: 'Customer Name', sample: 'Rajesh Patel' },
  { key: 'first_name', token: '{{first_name}}', label: 'First Name', sample: 'Rajesh' },
  { key: 'sender_number', token: '{{sender_number}}', label: 'Mobile Number', sample: '+91 9876543210' },
  { key: 'greeting', token: '{{greeting}}', label: 'Smart Greeting (IST)', sample: 'Good Morning' },
  { key: 'current_date', token: '{{current_date}}', label: 'Current Date', sample: '07-12-2026' },
  { key: 'current_time', token: '{{current_time}}', label: 'Current Time', sample: '11:45 AM' },
  { key: 'current_today', token: '{{current_today}}', label: 'Today Day', sample: 'Monday' },
  { key: 'business_name', token: '{{business_name}}', label: 'Business Name', sample: 'Laxtone Ceramic' },
  { key: 'business_number', token: '{{business_number}}', label: 'Business Number', sample: '+91 9099268044' },
  { key: 'campaign_name', token: '{{campaign_name}}', label: 'Campaign Name', sample: 'Festival Offer' },
  { key: 'TemplateName', token: '{{TemplateName}}', label: 'Template Name', sample: 'catalogue_promo' },
];

export interface DynamicVariableContext {
  profileName?: string;
  senderNumber?: string;
  wabaId?: string;
  businessName?: string;
  businessNumber?: string;
  userMessage?: string;
  flowName?: string;
  templateName?: string;
  campaignName?: string;
  receivedAt?: Date | string | number;
  now?: Date;
  timeZone?: string;
}

function formatDateParts(date: Date, timeZone: string) {
  try {
    const dateFmt = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const timeFmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const dayFmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'long',
    });
    const hour24Fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      hour12: false,
    });

    const dateStr = dateFmt.format(date).replace(/\//g, '-');
    const timeStr = timeFmt.format(date);
    const weekdayStr = dayFmt.format(date);
    const hour24 = parseInt(hour24Fmt.format(date), 10);
    const greeting =
      hour24 >= 5 && hour24 < 12
        ? 'Good Morning'
        : hour24 >= 12 && hour24 < 17
        ? 'Good Afternoon'
        : 'Good Evening';

    return { dateStr, timeStr, weekdayStr, greeting };
  } catch {
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateStr = `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
    const h = date.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    const timeStr = `${pad(h12)}:${pad(date.getMinutes())} ${ampm}`;
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weekdayStr = days[date.getDay()] || 'Today';
    const greeting = h >= 5 && h < 12 ? 'Good Morning' : h >= 12 && h < 17 ? 'Good Afternoon' : 'Good Evening';
    return { dateStr, timeStr, weekdayStr, greeting };
  }
}

function cleanDisplayProfileName(rawName?: string, rawPhone?: string): string {
  const name = String(rawName || '').trim();
  const digitsOnlyName = name.replace(/[^0-9]/g, '');
  const digitsOnlyPhone = String(rawPhone || '').replace(/[^0-9]/g, '');
  if (!name || (digitsOnlyName.length >= 8 && digitsOnlyName === digitsOnlyPhone)) {
    return 'Customer';
  }
  return name;
}

export function resolveDynamicVariables(input: string | undefined | null, ctx: DynamicVariableContext = {}): string {
  if (!input || typeof input !== 'string') return '';
  if (!input.includes('{{')) return input;

  const tz = ctx.timeZone || 'Asia/Kolkata';
  const nowDate = ctx.now instanceof Date && !isNaN(ctx.now.getTime()) ? ctx.now : new Date();
  let recDate = nowDate;
  if (ctx.receivedAt !== undefined && ctx.receivedAt !== null) {
    const parsed =
      ctx.receivedAt instanceof Date
        ? ctx.receivedAt
        : typeof ctx.receivedAt === 'number'
        ? new Date(ctx.receivedAt < 1e12 ? ctx.receivedAt * 1000 : ctx.receivedAt)
        : new Date(ctx.receivedAt);
    if (!isNaN(parsed.getTime())) {
      recDate = parsed;
    }
  }

  const nowParts = formatDateParts(nowDate, tz);
  const recParts = formatDateParts(recDate, tz);

  const profileName = cleanDisplayProfileName(ctx.profileName, ctx.senderNumber);
  const firstName = profileName.split(/\s+/)[0] || 'Customer';
  const senderNumber = String(ctx.senderNumber || '').trim();
  const businessName = String(ctx.businessName || '').trim();
  const businessNumber = String(ctx.businessNumber || '').trim();
  const wabaId = String(ctx.wabaId || '').trim();
  const userMessage = String(ctx.userMessage || '').trim();
  const flowName = String(ctx.flowName || '').trim();
  const templateName = String(ctx.templateName || '').trim();
  const campaignName = String(ctx.campaignName || '').trim();

  const lookup: Record<string, string> = {
    profilename: profileName,
    profile_name: profileName,
    customer_name: profileName,
    name: profileName,
    first_name: firstName,
    firstname: firstName,
    sender_number: senderNumber,
    phone: senderNumber,
    mobile: senderNumber,
    wabaid: wabaId,
    waba_id: wabaId,
    business_name: businessName,
    business_number: businessNumber,
    user_message: userMessage,
    clicked_button: userMessage,
    flow_name: flowName,
    templatename: templateName,
    template_name: templateName,
    campaign_name: campaignName,
    greeting: nowParts.greeting,
    current_date: nowParts.dateStr,
    current_time: nowParts.timeStr,
    current_today: nowParts.weekdayStr,
    current_day: nowParts.weekdayStr,
    received_at: `${recParts.dateStr}, ${recParts.timeStr}`,
  };

  // Match both standard ASCII tokens ({{profilename}}) and Unicode-styled tokens ({{𝗽𝗿𝗼𝗳𝗶𝗹𝗲𝗻𝗮𝗺𝗲}})
  return input.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (fullMatch, rawKey: string) => {
    const plainKey = stripUnicodeStyle(String(rawKey || '')).trim();
    if (!/^[a-zA-Z0-9_]+$/.test(plainKey)) {
      return fullMatch;
    }
    const normalizedKey = plainKey.toLowerCase();
    // Preserve numeric Meta template placeholders like {{1}}, {{2}}
    if (/^\d+$/.test(normalizedKey)) {
      return fullMatch;
    }
    if (normalizedKey in lookup) {
      const resolvedValue = lookup[normalizedKey];
      const styleFlags = detectUnicodeStyleFlags(String(rawKey || ''));
      if (styleFlags.bold || styleFlags.italic || styleFlags.strike || styleFlags.mono) {
        return applyUnicodeStyleFlags(resolvedValue, styleFlags);
      }
      return resolvedValue;
    }
    return fullMatch;
  });
}

/**
 * Resolves a single Meta Template parameter value identically for BOTH live preview and WhatsApp dispatch:
 * 1. Converts any legacy *bold*, _italic_, ~strike~, ```code``` markdown into real Unicode styled text
 *    (because Meta Template variables ignore markdown and render literal * asterisks on WhatsApp).
 * 2. Resolves all dynamic variables (including Unicode-styled tokens like {{𝗽𝗿𝗼𝗳𝗶𝗹𝗲𝗻𝗮𝗺𝗲}} -> 𝗩𝗶𝗷𝗮𝘆).
 */
export function resolveCampaignTemplateParam(
  rawVal: string | undefined | null,
  ctx: DynamicVariableContext = {}
): string {
  if (!rawVal || typeof rawVal !== 'string') return '';
  const unicodeStyled = convertMarkdownToUnicodeStyles(rawVal);
  return resolveDynamicVariables(unicodeStyled, ctx);
}

export function resolveVariableValuesMap(
  vars: Record<string, any> | undefined,
  ctx: DynamicVariableContext
): Record<string, string> {
  if (!vars || typeof vars !== 'object') return {};
  const resolved: Record<string, string> = {};
  for (const [key, rawVal] of Object.entries(vars)) {
    if (rawVal === undefined || rawVal === null) continue;
    const strVal = String(rawVal);
    if (
      key.startsWith('qr_payload_') ||
      key.startsWith('button_payload_') ||
      key.startsWith('header_media_') ||
      key === 'media_url' ||
      key === 'media_id'
    ) {
      resolved[key] = strVal;
    } else {
      resolved[key] = resolveCampaignTemplateParam(strVal, ctx);
    }
  }
  return resolved;
}

export function needsCampaignVariableContext(texts: Array<string | undefined | null>): boolean {
  return texts.some((t) => {
    if (typeof t !== 'string') return false;
    const plain = stripUnicodeStyle(t);
    return /\{\{\s*(templatename|template_name|campaign_name)\s*\}\}/i.test(plain);
  });
}

