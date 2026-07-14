import type { Locale } from "@/i18n/routing";

type Trilingual = Record<Locale, string>;

/* ---------------- Services ---------------- */
// Labels & descriptions live in messages (services.items.<key>).
export type ServiceKey = "web_app" | "ai_solutions" | "digital_marketing";

export const services: { key: ServiceKey; icon: string }[] = [
  { key: "web_app", icon: "code" },
  { key: "ai_solutions", icon: "cpu" },
  { key: "digital_marketing", icon: "bar-chart" },
];

// All three services are previewed on the homepage.
export const homepageServiceKeys: ServiceKey[] = [
  "web_app",
  "ai_solutions",
  "digital_marketing",
];

/* ---------------- Industries served ---------------- */
// Shown as chips in the "network" panel — labels live in messages (network.industries.<key>).
export const industries = [
  "retail",
  "manufacturing",
  "logistics",
  "food_beverage",
  "services",
] as const;

/* ---------------- Case studies ---------------- */
export type CaseStudy = {
  slug: string;
  industry: (typeof industries)[number];
  icon: string;
  title: Trilingual;
  summary: Trilingual;
  featured: boolean;
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "smart-pos-retail",
    industry: "retail",
    icon: "credit-card",
    title: {
      th: "ระบบ POS อัจฉริยะ",
      en: "Smart POS System",
      zh: "智能POS系统",
    },
    summary: {
      th: "เชื่อมสต๊อกหลายสาขาแบบเรียลไทม์ พร้อมแดชบอร์ดวิเคราะห์ยอดขาย",
      en: "Real-time multi-branch inventory sync with a sales analytics dashboard.",
      zh: "多分店库存实时同步，配备销售数据分析仪表板。",
    },
    featured: true,
  },
  {
    slug: "b2b-ecommerce-platform",
    industry: "manufacturing",
    icon: "layers",
    title: {
      th: "แพลตฟอร์ม E-commerce B2B",
      en: "B2B E-commerce Platform",
      zh: "B2B电子商务平台",
    },
    summary: {
      th: "ระบบสั่งซื้อและใบเสนอราคาอัตโนมัติสำหรับคู่ค้าองค์กร",
      en: "Automated ordering and quotation system for enterprise trade partners.",
      zh: "面向企业合作伙伴的自动化订购与报价系统。",
    },
    featured: true,
  },
  {
    slug: "ai-customer-chatbot",
    industry: "logistics",
    icon: "chat",
    title: {
      th: "Chatbot AI บริการลูกค้า",
      en: "AI Customer Service Chatbot",
      zh: "AI客服聊天机器人",
    },
    summary: {
      th: "ตอบคำถามและติดตามสถานะขนส่งอัตโนมัติผ่าน LINE OA",
      en: "Automated Q&A and shipment tracking via LINE Official Account.",
      zh: "通过LINE官方账号自动问答与物流状态查询。",
    },
    featured: true,
  },
];

/* ---------------- Articles ---------------- */
export type Article = {
  slug: string;
  category: string;
  publishedAt: string; // ISO date
  title: Trilingual;
  excerpt: Trilingual;
};

export const articles: Article[] = [
  {
    slug: "how-to-start-digital-transformation",
    category: "strategy",
    publishedAt: "2026-06-20",
    title: {
      th: "จะเริ่มต้น Digital Transformation อย่างไรดี",
      en: "How to Start Your Digital Transformation Journey",
      zh: "如何开始企业的数字化转型？",
    },
    excerpt: {
      th: "แนวทางเริ่มต้นสำหรับ SME ที่อยากปรับธุรกิจให้เป็นดิจิทัล ตั้งแต่ประเมินความพร้อมจนถึงเลือกโปรเจคแรก",
      en: "A starting guide for SMEs ready to go digital — from readiness assessment to picking your first project.",
      zh: "面向希望数字化的中小企业指南：从评估准备程度到选择第一个项目。",
    },
  },
  {
    slug: "ai-chatbot-for-sme",
    category: "ai",
    publishedAt: "2026-06-10",
    title: {
      th: "AI Chatbot ช่วยธุรกิจ SME ได้อย่างไร",
      en: "How AI Chatbots Help SME Businesses",
      zh: "AI聊天机器人如何帮助中小企业？",
    },
    excerpt: {
      th: "ตัวอย่างการใช้ AI Chatbot ลดภาระทีมบริการลูกค้าและตอบคำถามได้ตลอด 24 ชั่วโมง",
      en: "Real examples of AI chatbots reducing support workload and answering customers around the clock.",
      zh: "AI聊天机器人如何减轻客服负担并实现全天候自动回复的实际案例。",
    },
  },
  {
    slug: "what-makes-a-good-business-website",
    category: "web",
    publishedAt: "2026-05-28",
    title: {
      th: "เว็บไซต์ธุรกิจที่ดีต้องมีอะไรบ้าง",
      en: "What Makes a Good Business Website?",
      zh: "一个优秀的企业网站应该具备什么？",
    },
    excerpt: {
      th: "เช็กลิสต์องค์ประกอบสำคัญ ตั้งแต่ความเร็ว SEO ไปจนถึงประสบการณ์ผู้ใช้บนมือถือ",
      en: "A checklist of the essentials — from speed and SEO to a solid mobile experience.",
      zh: "从加载速度、SEO到移动端体验的关键要素清单。",
    },
  },
  {
    slug: "digital-marketing-for-sme-getting-started",
    category: "marketing",
    publishedAt: "2026-05-14",
    title: {
      th: "Digital Marketing สำหรับ SME เริ่มต้นอย่างไร",
      en: "Getting Started with Digital Marketing for SMEs",
      zh: "中小企业该如何开始数字营销？",
    },
    excerpt: {
      th: "วางแผนงบและช่องทางการตลาดดิจิทัลให้เหมาะกับธุรกิจขนาดเล็กถึงกลาง",
      en: "Planning a digital marketing budget and channel mix that fits a small-to-mid-size business.",
      zh: "为中小企业规划合适的数字营销预算与渠道组合。",
    },
  },
  {
    slug: "signs-your-business-is-ready-for-ai",
    category: "ai",
    publishedAt: "2026-04-30",
    title: {
      th: "5 สัญญาณที่บอกว่าธุรกิจคุณพร้อมใช้ AI",
      en: "5 Signs Your Business Is Ready for AI",
      zh: "5个信号告诉你，企业已经准备好引入AI了",
    },
    excerpt: {
      th: "สังเกตสัญญาณเหล่านี้ในองค์กรคุณ ก่อนตัดสินใจลงทุนกับโซลูชัน AI",
      en: "Watch for these signals in your organization before investing in an AI solution.",
      zh: "在投资AI解决方案前，先留意企业中的这些信号。",
    },
  },
  {
    slug: "choosing-the-right-tech-stack",
    category: "web",
    publishedAt: "2026-04-16",
    title: {
      th: "เลือก Tech Stack อย่างไรให้เหมาะกับธุรกิจ",
      en: "Choosing the Right Tech Stack for Your Business",
      zh: "如何为企业选择合适的技术栈？",
    },
    excerpt: {
      th: "เปรียบเทียบข้อดีข้อเสียของเทคโนโลยียอดนิยม เพื่อช่วยตัดสินใจก่อนเริ่มโปรเจค",
      en: "Weighing the trade-offs of popular technology choices before you kick off a project.",
      zh: "在项目启动前，权衡主流技术方案的优缺点。",
    },
  },
];
