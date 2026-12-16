export const ROLES = {
  admin: 'المدير العام',
  maint_manager: 'مدير الصيانة',
  supervisor: 'مشرف الصيانة',
  technician: 'فني',
  cs: 'خدمة العملاء',
  warehouse: 'مسؤول المخزن',
  accounts: 'قسم الحسابات',
  customer: 'عميل',
};

// وحدات النظام التي تُضبط عليها الصلاحيات (v=مشاهدة, e=تعديل, a=اعتماد, d=حذف)
export const MODULES = [
  { id: 'dashboard', label: 'لوحة الإدارة', icon: 'dash' },
  { id: 'tickets', label: 'البلاغات والأعطال', icon: 'alert' },
  { id: 'tasks', label: 'مهامي (الفني)', icon: 'wrench' },
  { id: 'visits', label: 'الصيانة الدورية', icon: 'cal' },
  { id: 'techReports', label: 'التقارير الفنية', icon: 'doc' },
  { id: 'customers', label: 'العملاء والمباني', icon: 'users' },
  { id: 'elevators', label: 'المصاعد', icon: 'lift' },
  { id: 'inventory', label: 'المخازن وقطع الغيار', icon: 'box' },
  { id: 'contracts', label: 'العقود والضمانات', icon: 'contract' },
  { id: 'aftersales', label: 'خدمة ما بعد البيع', icon: 'heart' },
  { id: 'team', label: 'الفرق الفنية', icon: 'team' },
  { id: 'analytics', label: 'التقارير والإحصائيات', icon: 'chart' },
  { id: 'users', label: 'المستخدمون والصلاحيات', icon: 'lock' },
  { id: 'audit', label: 'سجل العمليات', icon: 'log' },
  { id: 'settings', label: 'الإعدادات', icon: 'gear' },
  { id: 'portal', label: 'بوابة العميل', icon: 'home' },
];

const all = ['v', 'e', 'a', 'd'];
export const DEFAULT_PERMS = {
  admin: Object.fromEntries(MODULES.map((m) => [m.id, all])),
  maint_manager: {
    dashboard: ['v'], tickets: ['v', 'e', 'a'], visits: ['v', 'e', 'a'], techReports: ['v', 'e', 'a'],
    customers: ['v', 'e'], elevators: ['v', 'e'], inventory: ['v'], contracts: ['v'], aftersales: ['v', 'e'],
    team: ['v', 'e', 'a'], analytics: ['v'], audit: ['v'], settings: ['v', 'e'],
  },
  supervisor: {
    dashboard: ['v'], tickets: ['v', 'e'], visits: ['v', 'e'], techReports: ['v', 'e', 'a'],
    customers: ['v'], elevators: ['v'], team: ['v'], inventory: ['v'],
  },
  technician: { tasks: ['v', 'e'], elevators: ['v'], inventory: [] },
  cs: { tickets: ['v', 'e'], customers: ['v', 'e'], elevators: ['v'], aftersales: ['v', 'e', 'a'], contracts: ['v'] },
  warehouse: { inventory: ['v', 'e', 'a', 'd'], dashboard: [] },
  accounts: { contracts: ['v', 'e'], analytics: ['v'], customers: ['v'] },
  customer: { portal: ['v', 'e'] },
};

export const LANDING = {
  admin: 'dashboard', maint_manager: 'dashboard', supervisor: 'dashboard', technician: 'tasks',
  cs: 'tickets', warehouse: 'inventory', accounts: 'contracts', customer: 'portal',
};

export const GOVS = ['العاصمة', 'حولي', 'الفروانية', 'الأحمدي', 'الجهراء', 'مبارك الكبير'];

export const CATEGORIES = {
  electrical: 'أعطال كهربائية',
  mechanical: 'أعطال ميكانيكية',
  doors: 'مشاكل الأبواب',
  control: 'مشاكل لوحة التحكم',
  machine: 'مشاكل الماكينة',
  sensors: 'مشاكل الحساسات',
  safety: 'مشاكل نظام الأمان',
  stopped: 'أعطال التشغيل والتوقف',
  leveling: 'مشاكل مستوى الوقوف',
  rescue: 'أعطال الطوارئ والإنقاذ',
  parts: 'طلب تغيير قطع غيار',
  inspect: 'طلب فحص فني',
  complaint: 'شكاوى العملاء',
  extra: 'طلبات الصيانة الإضافية',
};

export const PRIORITIES = {
  critical: { label: 'طارئ جدًا', tone: 'red', rank: 0 },
  urgent: { label: 'عاجل', tone: 'orange', rank: 1 },
  medium: { label: 'متوسط', tone: 'blue', rank: 2 },
  normal: { label: 'عادي', tone: 'gray', rank: 3 },
};

export const TICKET_STATUS = {
  new: { label: 'جديد', tone: 'red' },
  assigned: { label: 'تم التعيين', tone: 'blue' },
  in_progress: { label: 'قيد التنفيذ', tone: 'orange' },
  pending_parts: { label: 'بانتظار قطع غيار', tone: 'purple' },
  resolved: { label: 'تم الحل - بانتظار الاعتماد', tone: 'teal' },
  closed: { label: 'مغلق', tone: 'green' },
};

export const VISIT_STATUS = {
  scheduled: { label: 'مجدولة', tone: 'blue' },
  in_progress: { label: 'قيد التنفيذ', tone: 'orange' },
  submitted: { label: 'بانتظار الاعتماد', tone: 'purple' },
  approved: { label: 'معتمدة', tone: 'green' },
  returned: { label: 'أُعيدت للاستكمال', tone: 'red' },
  cancelled: { label: 'ملغاة', tone: 'gray' },
};

export const ELEVATOR_STATUS = {
  working: { label: 'يعمل بصورة طبيعية', tone: 'green' },
  working_notes: { label: 'يعمل مع ملاحظات', tone: 'orange' },
  stopped: { label: 'متوقف عن العمل', tone: 'red' },
  needs_specialist: { label: 'يحتاج تدخل متخصص', tone: 'purple' },
};

export const ELEVATOR_TYPES = ['مصعد ركاب', 'مصعد بضائع', 'مصعد بانوراما', 'مصعد مستشفى', 'سلم متحرك'];

export const CHECK_STATES = {
  ok: { label: 'سليم', tone: 'green' },
  adjust: { label: 'يحتاج إلى ضبط', tone: 'blue' },
  maintain: { label: 'يحتاج إلى صيانة', tone: 'orange' },
  replace: { label: 'يحتاج إلى استبدال', tone: 'red' },
  follow: { label: 'يحتاج إلى متابعة', tone: 'purple' },
};

export const VISIT_RESULTS = {
  success: 'تمت الصيانة بنجاح',
  inspect_only: 'تم الفحص فقط',
  needs_parts: 'يحتاج إلى قطع غيار',
  needs_mgmt: 'يحتاج إلى موافقة الإدارة',
  needs_visit: 'يحتاج إلى زيارة أخرى',
  needs_engineer: 'يحتاج إلى تدخل مهندس متخصص',
};

export const SPECIALTIES = { electrical: 'كهرباء', mechanical: 'ميكانيكا', doors: 'أبواب', control: 'لوحات تحكم', rescue: 'إنقاذ وطوارئ' };

// قائمة الفحص الافتراضية (قابلة للتخصيص من الإعدادات)
export const DEFAULT_CHECKLIST = [
  { id: 'machine', name: 'ماكينة المصعد', faults: ['صوت غير طبيعي', 'ارتفاع حرارة', 'تسريب زيت', 'اهتزاز زائد', 'تآكل في البكرة'] },
  { id: 'panel', name: 'لوحة التحكم', faults: ['خطأ في الكود', 'قاطع كهربائي يفصل', 'تلف كارت التحكم', 'أسلاك مفكوكة', 'حرارة زائدة'] },
  { id: 'cabin_doors', name: 'أبواب الكابينة', faults: ['الباب لا يغلق بصورة كاملة', 'وجود صوت غير طبيعي', 'مشكلة في حساس الباب', 'مشكلة في القفل', 'بطء في الفتح أو الإغلاق', 'تلف أحد المكونات الميكانيكية'] },
  { id: 'landing_doors', name: 'أبواب الأدوار', faults: ['الباب لا يغلق بصورة كاملة', 'وجود صوت غير طبيعي', 'مشكلة في حساس الباب', 'مشكلة في القفل', 'بطء في الفتح أو الإغلاق', 'تلف أحد المكونات الميكانيكية'] },
  { id: 'sensors', name: 'أنظمة الحساسات', faults: ['حساس لا يستجيب', 'قراءة خاطئة', 'ستارة ضوئية معطلة', 'تلف الأسلاك'] },
  { id: 'brakes', name: 'الفرامل', faults: ['تآكل الأحذية', 'تأخر الاستجابة', 'ضبط غير صحيح'] },
  { id: 'cables', name: 'الكابلات والحبال', faults: ['تآكل ظاهر', 'اختلاف شد الحبال', 'تلف في الأسلاك', 'حاجة لتشحيم'] },
  { id: 'rescue', name: 'نظام الإنقاذ والطوارئ', faults: ['بطارية ضعيفة', 'جهاز الإنقاذ لا يعمل', 'الإنذار لا يعمل', 'الاتصال الداخلي معطل'] },
  { id: 'lighting', name: 'الإضاءة والتهوية', faults: ['إنارة معطلة', 'مروحة لا تعمل', 'ضعف تهوية'] },
  { id: 'leveling', name: 'مستوى الوقوف', faults: ['فرق في مستوى الوقوف', 'وقوف غير دقيق عند طابق معين', 'تذبذب عند الوصول'] },
  { id: 'safety', name: 'أنظمة الأمان', faults: ['مفتاح حد معطل', 'مانع التجاوز لا يعمل', 'منظم السرعة بحاجة لفحص', 'مفاتيح الأمان بحاجة لضبط'] },
];

export const NOTIF_LEVEL = { info: 'blue', warn: 'orange', danger: 'red', ok: 'green' };
