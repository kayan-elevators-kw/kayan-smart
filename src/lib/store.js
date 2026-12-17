import { useSyncExternalStore } from 'react';
import { DEFAULT_PERMS, DEFAULT_CHECKLIST, CATEGORIES } from './constants.js';
import { importMedia, getMedia, setMediaRemote } from './media.js';
import * as cloud from './cloud.js';

const KEY = 'kayan_smart_db_v1';
const SESSION = 'kayan_smart_user_v1';

const DAY = 86400000;
const now = () => Date.now();
export const uid = (p = '') => p + Math.random().toString(36).slice(2, 9);

/* ------------------------------------------------------------------ */
/* بيانات تجريبية                                                       */
/* ------------------------------------------------------------------ */
function seed() {
  const t = now();
  const d = (days, hours = 0) => t + days * DAY + hours * 3600000;

  const users = [
    { id: 'u_admin', name: 'خالد المطيري', role: 'admin', phone: '50010001', email: 'admin@kayan.com', active: true },
    { id: 'u_mm', name: 'م. فهد العنزي', role: 'maint_manager', phone: '50010002', email: 'fahad@kayan.com', active: true },
    { id: 'u_sup1', name: 'سالم الرشيدي', role: 'supervisor', phone: '50010003', email: 'salem@kayan.com', active: true, teamId: 'tm1' },
    { id: 'u_sup2', name: 'ناصر العجمي', role: 'supervisor', phone: '50010004', email: 'nasser@kayan.com', active: true, teamId: 'tm2' },
    { id: 'u_t1', name: 'أحمد حسن', role: 'technician', phone: '50020001', email: 'ahmed@kayan.com', active: true, specialty: ['electrical', 'control'], governorate: 'حولي', teamId: 'tm1', supervisorId: 'u_sup1' },
    { id: 'u_t2', name: 'محمود سعيد', role: 'technician', phone: '50020002', email: 'mahmoud@kayan.com', active: true, specialty: ['mechanical', 'doors'], governorate: 'العاصمة', teamId: 'tm1', supervisorId: 'u_sup1' },
    { id: 'u_t3', name: 'يوسف إبراهيم', role: 'technician', phone: '50020003', email: 'youssef@kayan.com', active: true, specialty: ['doors', 'rescue'], governorate: 'الفروانية', teamId: 'tm2', supervisorId: 'u_sup2' },
    { id: 'u_t4', name: 'عمر فاروق', role: 'technician', phone: '50020004', email: 'omar@kayan.com', active: true, specialty: ['electrical', 'mechanical', 'rescue'], governorate: 'الأحمدي', teamId: 'tm2', supervisorId: 'u_sup2' },
    { id: 'u_cs', name: 'مريم الكندري', role: 'cs', phone: '50030001', email: 'cs@kayan.com', active: true },
    { id: 'u_wh', name: 'بدر الهاجري', role: 'warehouse', phone: '50030002', email: 'store@kayan.com', active: true },
    { id: 'u_acc', name: 'هدى السالم', role: 'accounts', phone: '50030003', email: 'acc@kayan.com', active: true },
    { id: 'u_c1', name: 'إدارة برج السلام', role: 'customer', phone: '55550001', email: 'salam@example.com', active: true, customerId: 'c1' },
  ];

  const teams = [
    { id: 'tm1', name: 'فريق العاصمة وحولي', supervisorId: 'u_sup1' },
    { id: 'tm2', name: 'فريق الفروانية والأحمدي', supervisorId: 'u_sup2' },
  ];

  const customers = [
    { id: 'c1', name: 'شركة السلام العقارية', phone: '22440001', email: 'info@salam-re.com', address: 'الكويت - شرق', contact: 'عبدالله الصباح', altContact: '99001122', notes: 'عميل رئيسي - عقد شامل', lastContactAt: d(-12) },
    { id: 'c2', name: 'مجمع الأفنيوز التجاري', phone: '22440002', email: 'ops@avenues.example', address: 'الري - الفروانية', contact: 'فيصل الدوسري', altContact: '99002233', notes: '', lastContactAt: d(-5) },
    { id: 'c3', name: 'مستشفى الشفاء الأهلي', phone: '22440003', email: 'fm@shifa.example', address: 'حولي', contact: 'د. نورة الخالد', altContact: '99003344', notes: 'مصاعد المستشفى أولوية قصوى', lastContactAt: d(-90) },
    { id: 'c4', name: 'أبراج الخليج', phone: '22440004', email: 'gulf@towers.example', address: 'الأحمدي', contact: 'راشد المطيري', altContact: '', notes: '', lastContactAt: d(-30) },
    { id: 'c5', name: 'جمعية المنقف التعاونية', phone: '22440005', email: 'manqaf@coop.example', address: 'المنقف', contact: 'جاسم الفضلي', altContact: '', notes: '', lastContactAt: d(-75) },
  ];

  const buildings = [
    { id: 'b1', customerId: 'c1', name: 'برج السلام', gov: 'العاصمة', address: 'شرق - شارع الخليج', manager: 'عبدالله الصباح', phone: '99001122' },
    { id: 'b2', customerId: 'c1', name: 'مبنى السلام التجاري', gov: 'حولي', address: 'السالمية - شارع سالم المبارك', manager: 'ماجد العتيبي', phone: '99001133' },
    { id: 'b3', customerId: 'c2', name: 'الأفنيوز - الجناح الشمالي', gov: 'الفروانية', address: 'الري', manager: 'فيصل الدوسري', phone: '99002233' },
    { id: 'b4', customerId: 'c3', name: 'مستشفى الشفاء - المبنى الرئيسي', gov: 'حولي', address: 'حولي - شارع تونس', manager: 'م. أسامة', phone: '99003344' },
    { id: 'b5', customerId: 'c4', name: 'برج الخليج 1', gov: 'الأحمدي', address: 'الفنطاس', manager: 'راشد المطيري', phone: '99004455' },
    { id: 'b6', customerId: 'c5', name: 'مبنى الجمعية - المنقف', gov: 'الأحمدي', address: 'المنقف - قطعة 4', manager: 'جاسم الفضلي', phone: '99005566' },
  ];

  const mk = (n, buildingId, customerId, type, maker, model, cap, floors, instYears, status, techId, contractId) => ({
    id: `EL-${String(n).padStart(3, '0')}`, buildingId, customerId, type, maker, model, capacity: cap, floors,
    installedAt: d(-365 * instYears), machine: `${maker} GL-${100 + n}`, control: `${maker} MC-${20 + n}`, doors: n % 3 ? 'أبواب مركزية' : 'أبواب جانبية',
    status, techId, contractId,
  });
  const elevators = [
    mk(1, 'b1', 'c1', 'مصعد ركاب', 'Schindler', '3300', '1000 كجم', 22, 6, 'working', 'u_t2', 'ct1'),
    mk(2, 'b1', 'c1', 'مصعد ركاب', 'Schindler', '3300', '1000 كجم', 22, 6, 'working_notes', 'u_t2', 'ct1'),
    mk(3, 'b1', 'c1', 'مصعد بضائع', 'Kone', 'MonoSpace', '2000 كجم', 22, 6, 'working', 'u_t2', 'ct1'),
    mk(4, 'b2', 'c1', 'مصعد ركاب', 'Otis', 'Gen2', '800 كجم', 8, 4, 'working', 'u_t1', 'ct1'),
    mk(5, 'b2', 'c1', 'مصعد ركاب', 'Otis', 'Gen2', '800 كجم', 8, 4, 'working', 'u_t1', 'ct1'),
    mk(6, 'b3', 'c2', 'مصعد بانوراما', 'Mitsubishi', 'NEXIEZ', '1350 كجم', 5, 3, 'working', 'u_t3', 'ct2'),
    mk(7, 'b3', 'c2', 'مصعد ركاب', 'Mitsubishi', 'NEXIEZ', '1000 كجم', 5, 3, 'stopped', 'u_t3', 'ct2'),
    mk(8, 'b3', 'c2', 'مصعد بضائع', 'Kone', 'MiniSpace', '1600 كجم', 5, 3, 'working', 'u_t3', 'ct2'),
    mk(9, 'b4', 'c3', 'مصعد مستشفى', 'Schindler', '5500', '1600 كجم', 9, 7, 'working', 'u_t1', 'ct3'),
    mk(10, 'b4', 'c3', 'مصعد مستشفى', 'Schindler', '5500', '1600 كجم', 9, 7, 'working_notes', 'u_t1', 'ct3'),
    mk(11, 'b4', 'c3', 'مصعد ركاب', 'Otis', 'Gen2', '1000 كجم', 9, 7, 'working', 'u_t2', 'ct3'),
    mk(12, 'b5', 'c4', 'مصعد ركاب', 'Kone', 'MonoSpace', '1000 كجم', 30, 2, 'working', 'u_t4', 'ct4'),
    mk(13, 'b5', 'c4', 'مصعد ركاب', 'Kone', 'MonoSpace', '1000 كجم', 30, 2, 'working', 'u_t4', 'ct4'),
    mk(14, 'b5', 'c4', 'مصعد بانوراما', 'Kone', 'MonoSpace', '1000 كجم', 30, 2, 'needs_specialist', 'u_t4', 'ct4'),
    mk(15, 'b6', 'c5', 'مصعد ركاب', 'Otis', 'Gen2', '630 كجم', 3, 9, 'working', 'u_t4', 'ct5'),
    mk(16, 'b6', 'c5', 'مصعد بضائع', 'Fujitec', 'GX', '1000 كجم', 3, 9, 'working', 'u_t4', null),
  ];

  const contracts = [
    { id: 'ct1', no: 'CT-2026-001', customerId: 'c1', elevatorIds: ['EL-001', 'EL-002', 'EL-003', 'EL-004', 'EL-005'], start: d(-200), end: d(165), type: 'شامل', visitsPerYear: 12, value: 4800, coverage: 'قطع الغيار والعمالة', exclusions: 'أعمال التخريب والمياه', warrantyEnd: d(-100), docs: ['عقد_السلام.pdf'] },
    { id: 'ct2', no: 'CT-2026-002', customerId: 'c2', elevatorIds: ['EL-006', 'EL-007', 'EL-008'], start: d(-300), end: d(32), type: 'جزئي', visitsPerYear: 12, value: 2700, coverage: 'العمالة + القطع الصغيرة', exclusions: 'اللوحات والماكينات', warrantyEnd: d(120), docs: [] },
    { id: 'ct3', no: 'CT-2025-014', customerId: 'c3', elevatorIds: ['EL-009', 'EL-010', 'EL-011'], start: d(-350), end: d(15), type: 'شامل', visitsPerYear: 24, value: 7200, coverage: 'شامل مع طوارئ 24 ساعة', exclusions: '', warrantyEnd: d(-500), docs: ['عقد_الشفاء.pdf'] },
    { id: 'ct4', no: 'CT-2026-007', customerId: 'c4', elevatorIds: ['EL-012', 'EL-013', 'EL-014'], start: d(-60), end: d(305), type: 'شامل', visitsPerYear: 12, value: 5400, coverage: 'شامل', exclusions: '', warrantyEnd: d(300), docs: [] },
    { id: 'ct5', no: 'CT-2025-020', customerId: 'c5', elevatorIds: ['EL-015'], start: d(-400), end: d(-20), type: 'زيارات فقط', visitsPerYear: 6, value: 900, coverage: 'زيارات فحص فقط', exclusions: 'القطع والإصلاحات', warrantyEnd: d(-900), docs: [] },
  ];

  const parts = [
    { id: 'p1', code: 'DR-SNS-01', name: 'حساس باب الكابينة', type: 'حساسات', model: 'عام', qty: 14, min: 5, price: 18.5, supplier: 'الخليج للمعدات', receivedAt: d(-40) },
    { id: 'p2', code: 'DR-LCK-02', name: 'قفل باب الدور', type: 'أبواب', model: 'Schindler', qty: 6, min: 6, price: 26, supplier: 'الخليج للمعدات', receivedAt: d(-60) },
    { id: 'p3', code: 'CT-CARD-10', name: 'كارت تحكم رئيسي', type: 'تحكم', model: 'Kone', qty: 2, min: 3, price: 240, supplier: 'ألفا للمصاعد', receivedAt: d(-90) },
    { id: 'p4', code: 'BR-SHO-04', name: 'أحذية فرامل', type: 'فرامل', model: 'عام', qty: 20, min: 8, price: 35, supplier: 'ألفا للمصاعد', receivedAt: d(-20) },
    { id: 'p5', code: 'LT-LED-05', name: 'إنارة LED للكابينة', type: 'إضاءة', model: 'عام', qty: 40, min: 10, price: 6, supplier: 'الخليج للمعدات', receivedAt: d(-15) },
    { id: 'p6', code: 'RS-BAT-07', name: 'بطارية جهاز الإنقاذ', type: 'طوارئ', model: 'عام', qty: 4, min: 5, price: 55, supplier: 'ألفا للمصاعد', receivedAt: d(-70) },
    { id: 'p7', code: 'DR-BLT-09', name: 'سير فتح الأبواب', type: 'أبواب', model: 'Otis', qty: 9, min: 4, price: 22, supplier: 'الخليج للمعدات', receivedAt: d(-30) },
    { id: 'p8', code: 'CB-RPE-12', name: 'حبل سحب 8 مم', type: 'كابلات', model: 'عام', qty: 3, min: 2, price: 310, supplier: 'ألفا للمصاعد', receivedAt: d(-120) },
  ];

  const tk = (n, elevatorId, category, priority, status, desc, ageH, techId, by = 'u_cs') => {
    const el = elevators.find((e) => e.id === elevatorId);
    return {
      id: `tk${n}`, ref: `TK-2026-${String(n).padStart(4, '0')}`, customerId: el.customerId, buildingId: el.buildingId, elevatorId,
      category, priority, status, description: desc, createdAt: d(0, -ageH), createdBy: by, source: 'cs', techId: techId || null,
      photos: [], repeat: false, escalated: false, receivedAt: d(0, -ageH), dispatchedAt: techId ? d(0, -ageH + 0.3) : null,
    };
  };
  const tickets = [
    tk(1, 'EL-007', 'stopped', 'critical', 'new', 'المصعد متوقف بين الدورين الثاني والثالث ويوجد شخص محتجز', 0.2, null),
    tk(2, 'EL-002', 'doors', 'urgent', 'assigned', 'باب الكابينة لا يغلق بصورة كاملة ويصدر صوتًا', 5, 'u_t2'),
    tk(3, 'EL-002', 'doors', 'medium', 'closed', 'بطء في إغلاق الباب', 24 * 12, 'u_t2'),
    tk(4, 'EL-002', 'doors', 'medium', 'closed', 'الباب يعلق عند الطابق 14', 24 * 25, 'u_t2'),
    tk(5, 'EL-010', 'leveling', 'medium', 'in_progress', 'فرق في مستوى الوقوف عند الطابق الأرضي', 8, 'u_t1'),
    tk(6, 'EL-014', 'control', 'urgent', 'pending_parts', 'ظهور رمز خطأ على لوحة التحكم وتوقف متقطع', 48, 'u_t4'),
    tk(7, 'EL-005', 'inspect', 'normal', 'new', 'طلب فحص روتيني بعد تغيير الإدارة', 3, null),
    tk(8, 'EL-012', 'sensors', 'normal', 'closed', 'ستارة ضوئية تحتاج فحص', 24 * 6, 'u_t4'),
  ];
  tickets[1].repeat = true; // ثلاثة أعطال أبواب خلال فترة قصيرة

  const visits = [];
  const wo = (n, o) => visits.push({ id: `v${n}`, wo: `WO-2026-${String(n).padStart(4, '0')}`, type: 'ticket', status: 'scheduled', report: null, createdAt: t, ...o });
  wo(1, { ticketId: 'tk2', elevatorId: 'EL-002', techId: 'u_t2', scheduledAt: d(0, 1) });
  wo(2, { ticketId: 'tk5', elevatorId: 'EL-010', techId: 'u_t1', scheduledAt: d(0, -3), status: 'in_progress', startedAt: d(0, -2), arrivedAt: d(0, -2) });
  wo(3, { ticketId: 'tk6', elevatorId: 'EL-014', techId: 'u_t4', scheduledAt: d(-1) });
  wo(4, { type: 'periodic', elevatorId: 'EL-001', techId: 'u_t2', scheduledAt: d(1, 2) });
  wo(5, { type: 'periodic', elevatorId: 'EL-004', techId: 'u_t1', scheduledAt: d(0, 4) });
  wo(6, { type: 'periodic', elevatorId: 'EL-006', techId: 'u_t3', scheduledAt: d(-2) }); // متأخرة
  wo(7, { type: 'periodic', elevatorId: 'EL-012', techId: 'u_t4', scheduledAt: d(2) });
  wo(8, { type: 'periodic', elevatorId: 'EL-009', techId: 'u_t1', scheduledAt: d(3) });
  // زيارة سابقة معتمدة بتقييم
  visits.push({
    id: 'v9', wo: 'WO-2026-0009', type: 'ticket', ticketId: 'tk8', elevatorId: 'EL-012', techId: 'u_t4', scheduledAt: d(-6), status: 'approved',
    startedAt: d(-6), arrivedAt: d(-6), finishedAt: d(-6, 1), createdAt: d(-6),
    report: { generalStatus: 'working', checks: {}, spares: [], photosBefore: [], photosAfter: [], result: 'success', notes: 'تم ضبط الستارة الضوئية', signerName: 'راشد المطيري', signature: null, submittedAt: d(-6, 1), syncState: 'synced' },
    rating: { stars: 5, comment: 'خدمة سريعة ومحترمة' }, approvedBy: 'u_sup2', approvedAt: d(-5),
  });

  const partRequests = [
    { id: 'pr1', partId: 'p3', name: 'كارت تحكم رئيسي', qty: 1, reason: 'تلف كارت التحكم - EL-014', visitId: 'v3', elevatorId: 'EL-014', techId: 'u_t4', status: 'pending', at: d(-1), note: '' },
    { id: 'pr2', partId: 'p2', name: 'قفل باب الدور', qty: 1, reason: 'استبدال قفل - EL-002', visitId: 'v1', elevatorId: 'EL-002', techId: 'u_t2', status: 'pending', at: d(0, -2), note: '' },
  ];

  const complaints = [
    { id: 'cm1', no: 'CM-0001', customerId: 'c2', buildingId: 'b3', subject: 'تأخر الفني عن الموعد', text: 'حضر الفني متأخرًا ساعتين عن الموعد المتفق عليه', status: 'new', at: d(-2), handledBy: null, notes: '' },
    { id: 'cm2', no: 'CM-0002', customerId: 'c3', buildingId: 'b4', subject: 'ضوضاء من غرفة الماكينة', text: 'نسمع صوتًا مرتفعًا من غرفة الماكينة منذ أسبوع', status: 'in_progress', at: d(-6), handledBy: 'u_cs', notes: 'تم التنسيق لزيارة الفحص' },
  ];

  const notifications = [
    { id: 'n1', at: d(0, -0.2), toRoles: ['admin', 'maint_manager', 'supervisor', 'cs'], toUsers: [], title: 'بلاغ طارئ جديد', body: 'TK-2026-0001 - احتجاز شخص في المصعد EL-007 (الأفنيوز)', level: 'danger', link: { page: 'tickets', id: 'tk1' }, readBy: {}, deliveredTo: {} },
    { id: 'n2', at: d(0, -5), toRoles: ['admin', 'maint_manager', 'supervisor'], toUsers: [], title: 'عطل متكرر', body: 'تكرر عطل الأبواب 3 مرات خلال 30 يومًا في المصعد EL-002 - يلزم مراجعة السبب الجذري', level: 'warn', link: { page: 'elevators', id: 'EL-002' }, readBy: {}, deliveredTo: {} },
    { id: 'n3', at: d(0, -3), toRoles: ['admin', 'warehouse'], toUsers: [], title: 'انخفاض المخزون', body: 'كارت تحكم رئيسي: المتاح 2 أقل من الحد الأدنى 3', level: 'warn', link: { page: 'inventory' }, readBy: {}, deliveredTo: {} },
    { id: 'n4', at: d(0, -1), toRoles: ['admin', 'maint_manager', 'accounts'], toUsers: [], title: 'قرب انتهاء عقد', body: 'عقد CT-2025-014 (مستشفى الشفاء) ينتهي خلال 15 يومًا', level: 'warn', link: { page: 'contracts' }, readBy: {}, deliveredTo: {} },
  ];

  return {
    v: 1, users, teams, customers, buildings, elevators, contracts, parts, partMoves: [], partRequests, tickets, visits, complaints,
    notifications, audit: [{ id: 'a0', at: t, userId: 'u_admin', action: 'إنشاء', entity: 'النظام', details: 'تهيئة بيانات النظام التجريبية' }],
    counters: { tk: 8, wo: 9, cm: 2, ct: 5 },
    settings: defaultSettings(),
  };
}

/* ------------------------------------------------------------------ */
/* الوضع: سحابي (افتراضي) أو تجريبي محلي                                */
/* ------------------------------------------------------------------ */
const DEMO_KEY = 'kayan_demo';
export const isDemo = () => { try { return localStorage.getItem(DEMO_KEY) === '1'; } catch (e) { return false; } };
export const enterDemo = () => { try { localStorage.setItem(DEMO_KEY, '1'); } catch (e) { /* */ } location.reload(); };
export const exitDemo = () => { try { localStorage.removeItem(DEMO_KEY); localStorage.removeItem(SESSION); } catch (e) { /* */ } location.reload(); };
const DEMO = isDemo();
export const isCloud = () => !DEMO;

export function defaultSettings() {
  return {
    escalationMin: 5, contractAlertDays: 45, repeatFaultCount: 3, repeatFaultDays: 30,
    perms: DEFAULT_PERMS,
    checklists: { default: DEFAULT_CHECKLIST },
  };
}
function emptyDB() {
  return {
    v: 1, users: [], teams: [], customers: [], buildings: [], elevators: [], contracts: [], parts: [], partMoves: [], partRequests: [],
    tickets: [], visits: [], complaints: [], notifications: [], audit: [], counters: { tk: 0, wo: 0, cm: 0, ct: 0 }, settings: defaultSettings(),
  };
}

/* ------------------------------------------------------------------ */
/* المخزن (حالة + اشتراك)                                               */
/* ------------------------------------------------------------------ */
let db = DEMO ? load() : emptyDB();
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.v === 1) return parsed;
    }
  } catch (e) { /* ignore */ }
  const s = seed();
  persist(s);
  return s;
}
let cacheTimer = null;
function persist(d) {
  if (DEMO) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { console.warn('storage full', e); } return; }
  if (cloudState.status !== 'ready' || !sessionUserId) return;
  const uid = sessionUserId;
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => { try { localStorage.setItem(`kayan_cache_${uid}`, JSON.stringify({ at: Date.now(), db: d })); } catch (e) { /* */ } }, 1200);
}
export const getDB = () => db;
const subscribe = (cb) => { listeners.add(cb); return () => listeners.delete(cb); };
export const useDB = () => useSyncExternalStore(subscribe, getDB);

export function update(fn) {
  const next = structuredClone(db);
  fn(next);
  if (!DEMO && cloudState.status === 'ready') {
    const ops = collectChanges(next);
    if (ops.length) cloud.enqueue(ops);
  }
  db = next;
  persist(db);
  emit();
}
export function resetDB() { if (!DEMO) return; db = seed(); persist(db); emit(); }

/* ------------------------------------------------------------------ */
/* النسخ الاحتياطي                                                       */
/* ------------------------------------------------------------------ */
const LAST_BK = 'kayan_last_backup';
export const lastBackupAt = () => { try { return +localStorage.getItem(LAST_BK) || 0; } catch (e) { return 0; } };
export async function exportBackup() {
  // كل الصور والتوقيعات المشار إليها في البيانات (من الجهاز أو من السيرفر)
  const ids = [...new Set((JSON.stringify(db).match(/"m_[a-z0-9]{8}"/g) || []).map((x) => x.slice(1, -1)))];
  const media = {};
  for (let i = 0; i < ids.length; i += 6) {
    await Promise.all(ids.slice(i, i + 6).map(async (id) => { const v = await getMedia(id); if (v) media[id] = v; }));
  }
  const json = JSON.stringify({ app: 'kayan-smart', version: 1, at: Date.now(), db, media });
  try { localStorage.setItem(LAST_BK, String(Date.now())); } catch (e) { /* */ }
  emit();
  return json;
}
export async function importBackup(json) {
  const p = JSON.parse(json);
  const data = p.db || p; // يدعم النسخ القديمة
  if (!data || data.v !== 1 || !Array.isArray(data.users)) throw new Error('ملف غير صالح');
  if (DEMO) {
    if (p.media) await importMedia(p.media);
    db = data; persist(db); emit(); return;
  }
  const me = db.users.find((u) => u.id === sessionUserId);
  if (me?.role !== 'admin') throw new Error('الاستعادة في الوضع السحابي للمدير العام فقط');
  if (p.media) await importMedia(p.media);
  const next = structuredClone(data);
  next.users = db.users; // الحسابات تُدار من Supabase ولا تُستبدل
  next.settings = settingsFrom(next.settings);
  cloud.COLLS.forEach((c) => { next[c] = next[c] || []; sig[c].clear(); });
  sigSettings = '';
  const ops = collectChanges(next);
  db = next; persist(db); emit();
  if (ops.length) cloud.enqueue(ops);
  refreshAfterFlush();
}

/* ------------------------------------------------------------------ */
/* الجلسة                                                               */
/* ------------------------------------------------------------------ */
let sessionUserId = DEMO ? (() => { try { return localStorage.getItem(SESSION); } catch (e) { return null; } })() : null;
const sessListeners = new Set();
const emitSession = () => sessListeners.forEach((l) => l());
export const getSession = () => sessionUserId;
export function login(id) { if (!DEMO) return; sessionUserId = id; try { localStorage.setItem(SESSION, id); } catch (e) { /* */ } emitSession(); }
export function logout() {
  if (DEMO) { sessionUserId = null; try { localStorage.removeItem(SESSION); } catch (e) { /* */ } emitSession(); return; }
  cloud.signOut();
}
export const useSession = () => useSyncExternalStore((cb) => { sessListeners.add(cb); return () => sessListeners.delete(cb); }, getSession);

export function useUser() {
  const d = useDB();
  const id = useSession();
  return d.users.find((u) => u.id === id && u.active) || null;
}

/* ------------------------------------------------------------------ */
/* المزامنة السحابية                                                     */
/* ------------------------------------------------------------------ */
let cloudState = { status: DEMO ? 'demo' : 'booting', error: '', name: '', realtime: false };
const cloudListeners = new Set();
const setCloud = (patch) => { cloudState = { ...cloudState, ...patch }; cloudListeners.forEach((l) => l()); };
export const useCloud = () => useSyncExternalStore((cb) => { cloudListeners.add(cb); return () => cloudListeners.delete(cb); }, () => cloudState);
export const useOutbox = () => useSyncExternalStore(cloud.subscribeOutbox, cloud.outboxCount);
let errorHook = null;
export const setErrorHandler = (f) => { errorHook = f; };
export { cloud };
let noticeHook = null;
export const setNoticeHandler = (f) => { noticeHook = f; };

const sig = Object.fromEntries(cloud.COLLS.map((c) => [c, new Map()]));
const sigUsers = new Map();
let sigSettings = '';
const resetSigs = () => { cloud.COLLS.forEach((c) => sig[c].clear()); sigUsers.clear(); sigSettings = ''; };

function mergePerms(remote) {
  const out = {};
  Object.keys(DEFAULT_PERMS).forEach((r) => { out[r] = { ...DEFAULT_PERMS[r], ...(remote?.[r] || {}) }; });
  Object.keys(remote || {}).forEach((r) => { if (!out[r]) out[r] = remote[r]; });
  out.admin = DEFAULT_PERMS.admin; // لا يمكن قفل المدير العام خارج النظام
  return out;
}
function settingsFrom(remote) {
  const base = defaultSettings();
  if (!remote) return base;
  return { ...base, ...remote, perms: mergePerms(remote.perms), checklists: { ...base.checklists, ...(remote.checklists || {}) } };
}
function assemble(snap) {
  const d = emptyDB();
  d.users = snap.users;
  cloud.COLLS.forEach((c) => { d[c] = snap.data[c] || []; });
  d.settings = settingsFrom(snap.settings);
  return d;
}
function indexSigs(d, settingsOnServer) {
  resetSigs();
  cloud.COLLS.forEach((c) => d[c].forEach((doc) => sig[c].set(doc.id, JSON.stringify(doc))));
  d.users.forEach((u) => sigUsers.set(u.id, JSON.stringify(u)));
  sigSettings = settingsOnServer ? JSON.stringify(d.settings) : '';
}

// يستخرج التغييرات (المستندات الجديدة/المعدلة/المحذوفة) بالمقارنة مع آخر حالة متزامنة
function collectChanges(next) {
  const ops = [];
  for (const c of cloud.COLLS) {
    const m = sig[c]; const seen = new Set(); const rows = [];
    for (const doc of next[c]) {
      seen.add(doc.id);
      if (m.get(doc.id) !== JSON.stringify(doc)) {
        doc._u = Date.now();
        m.set(doc.id, JSON.stringify(doc));
        rows.push({ id: doc.id, data: doc });
      }
    }
    const gone = [...m.keys()].filter((id) => !seen.has(id));
    gone.forEach((id) => m.delete(id));
    if (rows.length) ops.push({ k: 'up', table: cloud.TABLE[c], rows });
    if (gone.length && !cloud.NO_DELETE.has(c)) ops.push({ k: 'del', table: cloud.TABLE[c], ids: gone });
  }
  if (JSON.stringify(next.settings) !== sigSettings) {
    next.settings._u = Date.now();
    sigSettings = JSON.stringify(next.settings);
    ops.push({ k: 'up', table: 'settings', rows: [{ id: 'main', data: next.settings }] });
  }
  for (const u of next.users) {
    const s = JSON.stringify(u); const old = sigUsers.get(u.id);
    if (old !== undefined && old !== s) ops.push({ k: 'prof', id: u.id, fields: cloud.userToProfile(u) });
    sigUsers.set(u.id, s);
  }
  return ops;
}

// تحديث وارد من السيرفر (من جهاز آخر)
function applyRemote(table, evt, row, oldRow) {
  if (cloudState.status !== 'ready') return;
  if (table === 'profiles') {
    if (evt === 'DELETE') { const id = oldRow?.id; db = { ...db, users: db.users.filter((u) => u.id !== id) }; sigUsers.delete(id); }
    else if (row) {
      const u = cloud.profileToUser(row);
      const has = db.users.some((x) => x.id === u.id);
      if (!has && !u.active && evt === 'INSERT') {
        const me = db.users.find((x) => x.id === sessionUserId);
        if (me && can(db, me, 'users', 'e') && noticeHook) noticeHook('طلب انضمام جديد', (u.name || u.email || 'مستخدم') + ' - افتح «المستخدمون» للموافقة');
      }
      db = { ...db, users: has ? db.users.map((x) => (x.id === u.id ? u : x)) : [...db.users, u] };
      sigUsers.set(u.id, JSON.stringify(u));
    }
  } else if (table === 'settings') {
    if (!row?.data) return;
    if ((db.settings._u || 0) > (row.data._u || 0)) return;
    const st = settingsFrom(row.data);
    db = { ...db, settings: st }; sigSettings = JSON.stringify(st);
  } else {
    const c = cloud.COLL_BY_TABLE[table]; if (!c) return;
    if (evt === 'DELETE') {
      const id = oldRow?.id; if (!id) return;
      db = { ...db, [c]: db[c].filter((x) => x.id !== id) }; sig[c].delete(id);
    } else if (row?.data) {
      const doc = row.data;
      const local = db[c].find((x) => x.id === doc.id);
      if (local && (local._u || 0) > (doc._u || 0)) return; // تعديل محلي أحدث
      db = { ...db, [c]: local ? db[c].map((x) => (x.id === doc.id ? doc : x)) : [doc, ...db[c]] };
      sig[c].set(doc.id, JSON.stringify(doc));
    }
  }
  persist(db); emit();
}

export async function refreshSnapshot() {
  if (DEMO || cloudState.status !== 'ready') return;
  try {
    const snap = await cloud.loadSnapshot();
    const d = assemble(snap);
    indexSigs(d, !!snap.settings);
    db = d; persist(db); emit();
  } catch (e) { /* يُعاد المحاولة لاحقًا */ }
}
async function refreshAfterFlush() {
  await cloud.flush();
  if (!cloud.outboxCount()) refreshSnapshot();
}

let bootedFor = null;
let unsubRT = null;
let rtWasDown = false;
const readCache = (uid) => { try { return JSON.parse(localStorage.getItem(`kayan_cache_${uid}`) || 'null'); } catch (e) { return null; } };

function teardown(uid) {
  try { unsubRT?.(); } catch (e) { /* */ }
  unsubRT = null; bootedFor = null; rtWasDown = false;
  cloud.setOutboxOwner(null);
  resetSigs();
  if (uid) { try { localStorage.removeItem(`kayan_cache_${uid}`); } catch (e) { /* */ } }
  db = emptyDB(); sessionUserId = null;
  emit(); emitSession();
}

async function bootUser(authUser) {
  bootedFor = authUser.id;
  setCloud({ status: 'loading', error: '' });
  try {
    const { data: prof, error } = await cloud.sb.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
    if (error) throw error;
    if (!prof) { bootedFor = null; setCloud({ status: 'error', error: 'لم يتم العثور على ملفك الشخصي. تواصل مع المدير.' }); return; }
    if (!prof.active) { setCloud({ status: 'pending', name: prof.name || authUser.email || '' }); return; }
    const snap = await cloud.loadSnapshot();
    startSession(authUser.id, assemble(snap), !!snap.settings);
    if (!snap.settings && cloud.profileToUser(prof).role === 'admin') update(() => {}); // أول تشغيل: حفظ الإعدادات الافتراضية
  } catch (e) {
    const cached = cloud.isRetryable(e) ? readCache(authUser.id) : null;
    if (cached?.db) { startSession(authUser.id, cached.db, true); return; }
    bootedFor = null;
    setCloud({ status: 'error', error: cloud.isRetryable(e) ? 'تعذر الاتصال بالإنترنت. تحقق من الشبكة ثم أعد المحاولة.' : `تعذر تحميل البيانات: ${e?.message || e}` });
  }
}

function startSession(uid, d, settingsOnServer) {
  cloud.setOutboxOwner(uid);
  cloud.setHandlers({
    onPermanent: (err) => errorHook?.(err?.code === '42501' ? 'ليس لديك صلاحية لتنفيذ هذا الإجراء - لم يُحفظ على السيرفر' : `تعذر الحفظ على السيرفر: ${err?.message || ''}`),
    afterFlush: (hadPermanent) => { if (hadPermanent) refreshSnapshot(); },
  });
  setMediaRemote(cloud.mediaRemote);
  indexSigs(d, settingsOnServer);
  db = d; sessionUserId = uid;
  setCloud({ status: 'ready', error: '' });
  persist(db);
  emit(); emitSession();
  try { unsubRT?.(); } catch (e) { /* */ }
  unsubRT = cloud.subscribeRealtime(applyRemote, (status) => {
    if (status === 'SUBSCRIBED') { setCloud({ realtime: true }); if (rtWasDown) { rtWasDown = false; refreshAfterFlush(); } }
    else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status)) { rtWasDown = true; setCloud({ realtime: false }); }
  });
  refreshAfterFlush();
}

export async function recheckProfile() {
  const { data } = await cloud.sb.auth.getSession();
  if (data.session) { bootedFor = null; await bootUser(data.session.user); } else setCloud({ status: 'signedout' });
}

if (!DEMO) {
  cloud.sb.auth.onAuthStateChange((event, session) => {
    // لا نستدعي Supabase مباشرة داخل هذه الدالة (تجنبًا للتعليق)
    setTimeout(() => {
      if (!session) { teardown(sessionUserId || bootedFor); setCloud({ status: 'signedout', error: '' }); return; }
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return;
      if (bootedFor === session.user.id && ['loading', 'ready', 'pending'].includes(cloudState.status)) return;
      bootUser(session.user);
    }, 0);
  });
  window.addEventListener('online', () => { if (cloudState.status === 'ready') refreshAfterFlush(); });
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (cloudState.status === 'ready' && hiddenAt && Date.now() - hiddenAt > 120000) refreshAfterFlush();
  });
}

export function can(d, user, module, action = 'v') {
  if (!user) return false;
  const p = d.settings.perms?.[user.role]?.[module];
  return !!p && p.includes(action);
}

/* ------------------------------------------------------------------ */
/* مساعدات داخلية (تُستخدم داخل update)                                 */
/* ------------------------------------------------------------------ */
function audit(d, action, entity, details) {
  d.audit.unshift({ id: uid('a'), at: now(), userId: getSession(), action, entity, details });
  if (d.audit.length > 1500) d.audit.length = 1500;
}
export function notify(d, { toRoles = [], toUsers = [], title, body, level = 'info', link }) {
  d.notifications.unshift({ id: uid('n'), at: now(), toRoles, toUsers, title, body, level, link, readBy: {}, deliveredTo: {} });
  if (d.notifications.length > 500) d.notifications.length = 500;
}
// أرقام مرجعية فريدة عبر الأجهزة (بدل العدّاد المحلي): مثال TK-261216-K3F9
const RC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = (prefix) => {
  const d = new Date(); let r = '';
  for (let i = 0; i < 4; i++) r += RC[Math.floor(Math.random() * RC.length)];
  return `${prefix}-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${r}`;
};

export function elLabel(d, id) {
  const e = d.elevators.find((x) => x.id === id);
  if (!e) return id;
  const b = d.buildings.find((x) => x.id === e.buildingId);
  return `${e.id}${b ? ' - ' + b.name : ''}`;
}

/* ------------------------------------------------------------------ */
/* الصحة، الأعطال المتكررة، التوزيع الذكي                              */
/* ------------------------------------------------------------------ */
export function elevatorHealth(d, elevatorId) {
  const since = now() - 90 * DAY;
  const tks = d.tickets.filter((t) => t.elevatorId === elevatorId && t.createdAt >= since);
  const emergencies = tks.filter((t) => t.priority === 'critical').length;
  const repeats = tks.filter((t) => t.repeat).length;
  const e = d.elevators.find((x) => x.id === elevatorId);
  let score = 100 - tks.length * 7 - emergencies * 12 - repeats * 8;
  if (e?.status === 'stopped') score -= 25;
  if (e?.status === 'needs_specialist') score -= 18;
  if (e?.status === 'working_notes') score -= 6;
  const overdue = d.visits.filter((v) => v.elevatorId === elevatorId && v.status === 'scheduled' && v.scheduledAt < now() - DAY).length;
  score -= overdue * 6;
  score = Math.max(5, Math.min(100, Math.round(score)));
  return { score, faults90: tks.length, emergencies, repeats, tone: score >= 80 ? 'green' : score >= 55 ? 'orange' : 'red', label: score >= 80 ? 'جيدة' : score >= 55 ? 'تحتاج متابعة' : 'حرجة - فحص إضافي' };
}

export function suggestTechnicians(d, elevatorId, category) {
  const el = d.elevators.find((e) => e.id === elevatorId);
  const b = el && d.buildings.find((x) => x.id === el.buildingId);
  const need = { doors: 'doors', electrical: 'electrical', control: 'control', mechanical: 'mechanical', machine: 'mechanical', rescue: 'rescue', stopped: 'electrical', safety: 'electrical', sensors: 'electrical', leveling: 'control' }[category];
  return d.users.filter((u) => u.role === 'technician' && u.active).map((u) => {
    const reasons = [];
    let score = 20;
    if (need && u.specialty?.includes(need)) { score += 40; reasons.push('تخصص مناسب'); }
    if (b && u.governorate === b.gov) { score += 30; reasons.push('نفس المنطقة'); }
    if (el && el.techId === u.id) { score += 10; reasons.push('الفني المسؤول عن المصعد'); }
    const open = d.visits.filter((v) => v.techId === u.id && ['scheduled', 'in_progress', 'returned'].includes(v.status)).length;
    const busy = d.visits.filter((v) => v.techId === u.id && v.status === 'in_progress').length;
    score -= open * 4 + busy * 10;
    reasons.push(busy ? 'منشغل بمهمة حالية' : open > 2 ? `لديه ${open} مهام` : 'متاح');
    return { user: u, score, reasons, open, busy };
  }).sort((a, b2) => b2.score - a.score);
}

/* ------------------------------------------------------------------ */
/* عمليات البلاغات                                                       */
/* ------------------------------------------------------------------ */
export function createTicket(data) {
  let created;
  update((d) => {
    const el = d.elevators.find((e) => e.id === data.elevatorId);
    const t = {
      id: uid('tk'), ref: code('TK'),
      customerId: el.customerId, buildingId: el.buildingId, elevatorId: el.id,
      category: data.category, priority: data.priority, status: 'new', description: data.description || '',
      reporter: data.reporter || '', reporterPhone: data.reporterPhone || '',
      source: data.source || 'cs', photos: data.photos || [], createdAt: now(), createdBy: getSession(),
      receivedAt: now(), dispatchedAt: null, arrivedAt: null, closedAt: null, techId: null, repeat: false, escalated: false,
    };
    // اكتشاف تكرار العطل
    const win = d.settings.repeatFaultDays * DAY;
    const same = d.tickets.filter((x) => x.elevatorId === t.elevatorId && x.category === t.category && x.createdAt >= now() - win).length + 1;
    if (same >= d.settings.repeatFaultCount) {
      t.repeat = true;
      notify(d, { toRoles: ['admin', 'maint_manager', 'supervisor'], title: 'عطل متكرر', body: `تكرر "${CATEGORIES[t.category]}" ${same} مرات خلال ${d.settings.repeatFaultDays} يومًا في ${elLabel(d, t.elevatorId)} - يلزم مراجعة السبب الجذري`, level: 'warn', link: { page: 'elevators', id: t.elevatorId } });
    }
    d.tickets.unshift(t);
    if (t.priority === 'critical') {
      notify(d, { toRoles: ['admin', 'maint_manager', 'supervisor', 'cs'], title: 'بلاغ طارئ جديد', body: `${t.ref} - ${elLabel(d, t.elevatorId)}: ${t.description || CATEGORIES[t.category]}`, level: 'danger', link: { page: 'tickets', id: t.id } });
    } else {
      notify(d, { toRoles: ['admin', 'maint_manager', 'supervisor'], title: 'بلاغ عطل جديد', body: `${t.ref} - ${elLabel(d, t.elevatorId)}`, level: 'info', link: { page: 'tickets', id: t.id } });
    }
    audit(d, 'إنشاء', 'بلاغ', `${t.ref} - ${elLabel(d, t.elevatorId)}`);
    created = t;
  });
  return created;
}

export function assignTicket(ticketId, techId, scheduledAt) {
  update((d) => {
    const t = d.tickets.find((x) => x.id === ticketId);
    if (!t) return;
    t.techId = techId; t.status = t.status === 'new' ? 'assigned' : t.status;
    if (!t.dispatchedAt) t.dispatchedAt = now();
    let v = d.visits.find((x) => x.ticketId === ticketId && ['scheduled', 'returned', 'in_progress'].includes(x.status));
    if (v) { v.techId = techId; v.scheduledAt = scheduledAt; }
    else {
      v = { id: uid('v'), wo: code('WO'), type: 'ticket', ticketId, elevatorId: t.elevatorId, techId, scheduledAt, status: 'scheduled', report: null, createdAt: now() };
      d.visits.unshift(v);
    }
    const tech = d.users.find((u) => u.id === techId);
    notify(d, { toUsers: [techId], title: t.priority === 'critical' ? 'مهمة طارئة' : 'تم تعيين مهمة جديدة', body: `${t.ref} - ${elLabel(d, t.elevatorId)}`, level: t.priority === 'critical' ? 'danger' : 'info', link: { page: 'tasks', id: v.id } });
    audit(d, 'تعيين فني', 'بلاغ', `${t.ref} ← ${tech?.name}`);
  });
}

export function updateTicket(id, patch, note) {
  update((d) => {
    const t = d.tickets.find((x) => x.id === id);
    if (!t) return;
    Object.assign(t, patch);
    if (patch.status === 'closed') t.closedAt = now();
    audit(d, 'تعديل', 'بلاغ', `${t.ref}${note ? ' - ' + note : ''}`);
  });
}

/* ------------------------------------------------------------------ */
/* الزيارات والتقارير الفنية                                             */
/* ------------------------------------------------------------------ */
export function startVisit(visitId, geo) {
  update((d) => {
    const v = d.visits.find((x) => x.id === visitId);
    if (!v) return;
    v.status = 'in_progress';
    v.startedAt = v.startedAt || now();
    v.arrivedAt = v.arrivedAt || now();
    if (geo) v.geo = geo;
    if (v.ticketId) {
      const t = d.tickets.find((x) => x.id === v.ticketId);
      if (t) { t.status = 'in_progress'; t.arrivedAt = t.arrivedAt || now(); }
    }
    audit(d, 'بدء زيارة', 'أمر عمل', `${v.wo} - ${elLabel(d, v.elevatorId)}`);
  });
}

export function saveDraft(visitId, report) {
  update((d) => { const v = d.visits.find((x) => x.id === visitId); if (v) v.report = { ...(v.report || {}), ...report, draft: true }; });
}

export function submitReport(visitId, report) {
  update((d) => {
    const v = d.visits.find((x) => x.id === visitId);
    if (!v) return;
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    v.report = { ...report, draft: false, submittedAt: now(), syncState: online ? 'synced' : 'pending' };
    v.status = 'submitted';
    v.finishedAt = now();
    // طلبات قطع الغيار
    (report.spares || []).filter((s) => s.action === 'request').forEach((s) => {
      d.partRequests.unshift({ id: uid('pr'), partId: s.partId || null, name: s.name, qty: s.qty, reason: `${s.reason || 'مطلوب في الزيارة'} - ${v.elevatorId}`, visitId, elevatorId: v.elevatorId, techId: v.techId, status: 'pending', at: now(), note: '' });
      notify(d, { toRoles: ['warehouse'], title: 'طلب قطعة غيار جديد', body: `${s.name} × ${s.qty} - ${v.elevatorId}`, level: 'info', link: { page: 'inventory' } });
    });
    if (v.ticketId) {
      const t = d.tickets.find((x) => x.id === v.ticketId);
      if (t) t.status = 'resolved';
    }
    notify(d, { toRoles: ['supervisor', 'maint_manager'], title: 'تقرير فني ينتظر الاعتماد', body: `${v.wo} - ${elLabel(d, v.elevatorId)}`, level: 'info', link: { page: 'techReports', id: v.id } });
    audit(d, 'إرسال تقرير', 'تقرير فني', `${v.wo}${online ? '' : ' (بانتظار المزامنة)'}`);
  });
}

export function syncPending() {
  const d0 = getDB();
  if (!d0.visits.some((v) => v.report?.syncState === 'pending')) return 0;
  let n = 0;
  update((d) => {
    d.visits.forEach((v) => { if (v.report?.syncState === 'pending') { v.report.syncState = 'synced'; n++; } });
    if (n) audit(d, 'مزامنة', 'تقارير', `تمت مزامنة ${n} تقرير`);
  });
  return n;
}

export function reviewReport(visitId, decision, note) {
  update((d) => {
    const v = d.visits.find((x) => x.id === visitId);
    if (!v) return;
    v.supNotes = note || v.supNotes;
    const t = v.ticketId && d.tickets.find((x) => x.id === v.ticketId);
    const el = d.elevators.find((x) => x.id === v.elevatorId);
    if (decision === 'approve') {
      v.status = 'approved'; v.approvedBy = getSession(); v.approvedAt = now();
      if (el && v.report?.generalStatus) el.status = v.report.generalStatus;
      if (t) {
        const r = v.report?.result;
        if (r === 'success' || r === 'inspect_only') { t.status = 'closed'; t.closedAt = now(); }
        else if (r === 'needs_parts') t.status = 'pending_parts';
        else { t.status = 'new'; t.techId = null; notify(d, { toRoles: ['supervisor', 'maint_manager'], title: 'بلاغ يحتاج متابعة', body: `${t.ref}: ${VISIT_RESULT_TEXT[r] || ''}`, level: 'warn', link: { page: 'tickets', id: t.id } }); }
      }
      // استبدال قطع غيار مسجلة مباشرة => خصم من المخزون
      (v.report?.spares || []).filter((s) => s.action === 'replace' && s.partId).forEach((s) => {
        const p = d.parts.find((x) => x.id === s.partId);
        if (p) { p.qty = Math.max(0, p.qty - s.qty); d.partMoves.unshift({ id: uid('pm'), partId: p.id, kind: 'out', qty: s.qty, elevatorId: v.elevatorId, woId: v.wo, by: getSession(), at: now() }); lowStockCheck(d, p); }
      });
      notify(d, { toUsers: [v.techId], title: 'تم اعتماد تقريرك', body: `${v.wo}`, level: 'ok', link: { page: 'tasks', id: v.id } });
      audit(d, 'اعتماد', 'تقرير فني', v.wo);
    } else {
      v.status = 'returned';
      if (t) t.status = 'in_progress';
      notify(d, { toUsers: [v.techId], title: 'تقرير أُعيد للتعديل', body: `${v.wo}: ${note || ''}`, level: 'warn', link: { page: 'tasks', id: v.id } });
      audit(d, 'إعادة للتعديل', 'تقرير فني', `${v.wo} - ${note || ''}`);
    }
  });
}
const VISIT_RESULT_TEXT = { needs_mgmt: 'يحتاج موافقة الإدارة', needs_visit: 'يحتاج زيارة أخرى', needs_engineer: 'يحتاج مهندس متخصص' };

export function rateVisit(visitId, stars, comment) {
  update((d) => { const v = d.visits.find((x) => x.id === visitId); if (v) { v.rating = { stars, comment }; audit(d, 'تقييم', 'زيارة', `${v.wo}: ${stars}/5`); } });
}

export function addVisit(data) {
  let created;
  update((d) => {
    const v = { id: uid('v'), wo: code('WO'), type: data.type || 'periodic', elevatorId: data.elevatorId, techId: data.techId, scheduledAt: data.scheduledAt, status: 'scheduled', report: null, createdAt: now(), note: data.note || '' };
    d.visits.unshift(v);
    notify(d, { toUsers: [v.techId], title: 'تم تعيين مهمة جديدة', body: `${v.wo} - ${elLabel(d, v.elevatorId)}`, level: 'info', link: { page: 'tasks', id: v.id } });
    audit(d, 'إنشاء', 'أمر عمل', `${v.wo} - ${elLabel(d, v.elevatorId)}`);
    created = v;
  });
  return created;
}

export function rescheduleVisit(id, scheduledAt, techId) {
  update((d) => {
    const v = d.visits.find((x) => x.id === id); if (!v) return;
    const old = v.techId;
    v.scheduledAt = scheduledAt; if (techId) v.techId = techId;
    if (techId && techId !== old) notify(d, { toUsers: [techId], title: 'تم تعيين مهمة جديدة', body: `${v.wo} - ${elLabel(d, v.elevatorId)}`, level: 'info', link: { page: 'tasks', id: v.id } });
    audit(d, 'إعادة جدولة', 'أمر عمل', v.wo);
  });
}
export function cancelVisit(id, reason) {
  update((d) => { const v = d.visits.find((x) => x.id === id); if (!v) return; v.status = 'cancelled'; v.cancelReason = reason; audit(d, 'إلغاء', 'أمر عمل', `${v.wo} - ${reason || ''}`); });
}

// توليد جدول زيارات الشهر للمصاعد ذات العقود السارية
export function generateMonthlySchedule(year, month) {
  let created = 0, skipped = 0;
  update((d) => {
    const start = new Date(year, month, 1).getTime();
    const end = new Date(year, month + 1, 1).getTime();
    d.elevators.forEach((el, idx) => {
      const c = d.contracts.find((x) => x.id === el.contractId);
      const active = c && c.start <= end && c.end >= start;
      if (!active) { skipped++; return; }
      const exists = d.visits.some((v) => v.type === 'periodic' && v.elevatorId === el.id && v.scheduledAt >= start && v.scheduledAt < end && v.status !== 'cancelled');
      if (exists) return;
      const perYear = c.visitsPerYear || 12;
      if (perYear < 12 && month % Math.round(12 / perYear) !== 0) return;
      const times = perYear >= 24 ? 2 : 1;
      for (let k = 0; k < times; k++) {
        const day = Math.min(27, 3 + ((idx * 2 + k * 14) % 24));
          const v = { id: uid('v'), wo: code('WO'), type: 'periodic', elevatorId: el.id, techId: el.techId, scheduledAt: new Date(year, month, day, 9 + (idx % 5)).getTime(), status: 'scheduled', report: null, createdAt: now() };
        d.visits.push(v); created++;
        if (v.techId) notify(d, { toUsers: [v.techId], title: 'زيارة صيانة دورية', body: `${v.wo} - ${elLabel(d, v.elevatorId)}`, level: 'info', link: { page: 'tasks', id: v.id } });
      }
    });
    audit(d, 'توليد جدول', 'الصيانة الدورية', `${created} زيارة (تخطي ${skipped} مصعد بلا عقد ساري)`);
  });
  return { created, skipped };
}

/* ------------------------------------------------------------------ */
/* المخزن                                                                */
/* ------------------------------------------------------------------ */
function lowStockCheck(d, p) {
  if (p.qty < p.min) notify(d, { toRoles: ['admin', 'warehouse', 'maint_manager'], title: 'انخفاض المخزون', body: `${p.name}: المتاح ${p.qty} أقل من الحد الأدنى ${p.min}`, level: 'warn', link: { page: 'inventory' } });
}
export function decidePartRequest(id, decision, note) {
  update((d) => {
    const r = d.partRequests.find((x) => x.id === id); if (!r) return;
    const p = r.partId && d.parts.find((x) => x.id === r.partId);
    if (decision === 'issue') {
      if (!p || p.qty < r.qty) { r.status = 'unavailable'; r.note = 'الكمية غير متوفرة'; }
      else {
        p.qty -= r.qty; r.status = 'issued'; r.note = note || '';
        d.partMoves.unshift({ id: uid('pm'), partId: p.id, kind: 'out', qty: r.qty, elevatorId: r.elevatorId, woId: d.visits.find((v) => v.id === r.visitId)?.wo, by: getSession(), at: now() });
        lowStockCheck(d, p);
      }
    } else { r.status = decision; r.note = note || ''; }
    notify(d, { toUsers: [r.techId], title: 'تحديث طلب قطعة غيار', body: `${r.name}: ${{ issued: 'تم الصرف', rejected: 'مرفوض', unavailable: 'غير متوفر', approved: 'تمت الموافقة' }[r.status] || r.status}`, level: r.status === 'issued' ? 'ok' : 'warn', link: { page: 'tasks' } });
    audit(d, 'قرار طلب قطعة', 'مخزن', `${r.name} × ${r.qty} → ${r.status}`);
  });
}
export function receivePart(partId, qty, note) {
  update((d) => {
    const p = d.parts.find((x) => x.id === partId); if (!p) return;
    p.qty += qty; p.receivedAt = now();
    d.partMoves.unshift({ id: uid('pm'), partId, kind: 'in', qty, by: getSession(), at: now(), note });
    audit(d, 'استلام', 'مخزن', `${p.name} × ${qty}`);
  });
}
export function savePart(part) {
  update((d) => {
    if (part.id) { Object.assign(d.parts.find((x) => x.id === part.id), part); audit(d, 'تعديل', 'قطعة غيار', part.name); }
    else { d.parts.unshift({ ...part, id: uid('p'), receivedAt: now() }); audit(d, 'إضافة', 'قطعة غيار', part.name); }
  });
}
export function deletePart(id) { update((d) => { const p = d.parts.find((x) => x.id === id); d.parts = d.parts.filter((x) => x.id !== id); audit(d, 'حذف', 'قطعة غيار', p?.name); }); }

/* ------------------------------------------------------------------ */
/* كيانات عامة                                                           */
/* ------------------------------------------------------------------ */
export function saveEntity(coll, item, label, nameField = 'name') {
  let saved;
  update((d) => {
    if (item.id && d[coll].some((x) => x.id === item.id)) {
      Object.assign(d[coll].find((x) => x.id === item.id), item); saved = item;
      audit(d, 'تعديل', label, item[nameField] || item.id);
    } else {
      saved = { ...item, id: item.id || uid(coll[0]) };
      d[coll].unshift(saved);
      audit(d, 'إضافة', label, saved[nameField] || saved.id);
    }
  });
  return saved;
}
export function deleteEntity(coll, id, label, text) {
  update((d) => { d[coll] = d[coll].filter((x) => x.id !== id); audit(d, 'حذف', label, text || id); });
}

export function saveContract(c) {
  update((d) => {
    if (c.id && d.contracts.some((x) => x.id === c.id)) { Object.assign(d.contracts.find((x) => x.id === c.id), c); audit(d, 'تعديل', 'عقد', c.no); }
    else {
      const n = { ...c, id: uid('ct'), no: c.no || code('CT') };
      d.contracts.unshift(n); audit(d, 'إضافة', 'عقد', n.no);
      c = n;
    }
    // ربط المصاعد بالعقد
    d.elevators.forEach((e) => { if (c.elevatorIds.includes(e.id)) e.contractId = c.id; else if (e.contractId === c.id) e.contractId = null; });
  });
}

export function createComplaint(data) {
  update((d) => {
    const c = { id: uid('cm'), no: code('CM'), status: 'new', at: now(), handledBy: null, notes: '', ...data };
    d.complaints.unshift(c);
    notify(d, { toRoles: ['cs', 'maint_manager', 'admin'], title: 'شكوى جديدة', body: `${c.no}: ${c.subject}`, level: 'warn', link: { page: 'aftersales' } });
    audit(d, 'إنشاء', 'شكوى', c.no);
  });
}
export function updateComplaint(id, patch) {
  update((d) => { const c = d.complaints.find((x) => x.id === id); if (!c) return; Object.assign(c, patch); audit(d, 'تحديث', 'شكوى', `${c.no} → ${patch.status || ''}`); });
}
export function touchCustomer(id) {
  update((d) => { const c = d.customers.find((x) => x.id === id); if (c) { c.lastContactAt = now(); audit(d, 'تواصل', 'عميل', c.name); } });
}

export function savePerms(role, module, actions) {
  update((d) => { d.settings.perms[role] = { ...(d.settings.perms[role] || {}), [module]: actions }; audit(d, 'تعديل صلاحيات', 'مستخدمون', `${role} / ${module}`); });
}
export function saveSettings(patch) { update((d) => { Object.assign(d.settings, patch); audit(d, 'تعديل', 'إعدادات', Object.keys(patch).join(', ')); }); }

// ---- إشعارات ----
export function notificationsFor(d, user) {
  if (!user) return [];
  return d.notifications.filter((n) => n.toUsers.includes(user.id) || n.toRoles.includes(user.role));
}
export function markRead(ids, userId) {
  update((d) => { d.notifications.forEach((n) => { if (ids.includes(n.id)) { n.readBy[userId] = now(); n.deliveredTo[userId] = n.deliveredTo[userId] || now(); } }); });
}
export function markDelivered(userId) {
  const d0 = getDB();
  const role = d0.users.find((u) => u.id === userId)?.role;
  // في الوضع السحابي نسجّل الاستلام للإشعارات الموجهة للشخص مباشرة فقط (لتقليل الكتابة على السيرفر)
  const mine = (n) => n.toUsers.includes(userId) || (DEMO && n.toRoles.includes(role));
  if (!d0.notifications.some((n) => mine(n) && !n.deliveredTo[userId])) return;
  update((d) => { d.notifications.forEach((n) => { if (mine(n) && !n.deliveredTo[userId]) n.deliveredTo[userId] = now(); }); });
}

// ---- تصعيد البلاغات الطارئة ----
export function runEscalation() {
  const d0 = getDB();
  const limit = d0.settings.escalationMin * 60000;
  const late = d0.tickets.filter((t) => t.priority === 'critical' && t.status === 'new' && !t.escalated && now() - t.receivedAt > limit);
  if (!late.length) return;
  update((d) => {
    late.forEach((x) => {
      const t = d.tickets.find((y) => y.id === x.id); t.escalated = true;
      notify(d, { toRoles: ['admin', 'maint_manager'], title: 'تصعيد تلقائي: بلاغ طارئ بلا استجابة', body: `${t.ref} - ${elLabel(d, t.elevatorId)} لم يُعيَّن له فريق خلال ${d.settings.escalationMin} دقائق`, level: 'danger', link: { page: 'tickets', id: t.id } });
      audit(d, 'تصعيد تلقائي', 'بلاغ طارئ', t.ref);
    });
  });
}

// ---- تنبيهات العقود ----
export function runContractAlerts() {
  const d0 = getDB();
  const lim = now() + d0.settings.contractAlertDays * DAY;
  const todo = d0.contracts.filter((c) => c.end > now() && c.end <= lim && !c.alerted);
  if (!todo.length) return;
  update((d) => {
    todo.forEach((x) => {
      const c = d.contracts.find((y) => y.id === x.id); c.alerted = true;
      notify(d, { toRoles: ['admin', 'maint_manager', 'accounts'], title: 'قرب انتهاء عقد', body: `${c.no} ينتهي خلال ${Math.ceil((c.end - now()) / DAY)} يومًا`, level: 'warn', link: { page: 'contracts' } });
    });
  });
}

export const DAYMS = DAY;
