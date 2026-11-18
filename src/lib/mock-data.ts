// Placeholder data used until the backend API (T5, T9) is ready.
// Replace these imports with calls to `api` from "@/lib/api" in T12–T14.

export type Box = {
  id: string;
  name: string;
  url: string;
  domain: string;
  clickCount: number;
  /** Stand-in for the uploaded banner image. */
  banner: { bg: string; fg: string; accent: string };
};

export type Article = {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  sourceUrl?: string;
  body: string[];
};

export const boxes: Box[] = [
  { id: "b1", name: "Frameforge", domain: "frameforge.ai", clickCount: 12480, banner: { bg: "#1E1B4B", fg: "#FFFFFF", accent: "#6366F1" } },
  { id: "b2", name: "Lumen Motion", domain: "lumenmotion.io", clickCount: 9862, banner: { bg: "#FDE68A", fg: "#0A0A0A", accent: "#F59E0B" } },
  { id: "b3", name: "Reelsmith", domain: "reelsmith.app", clickCount: 8115, banner: { bg: "#0F766E", fg: "#FFFFFF", accent: "#5EEAD4" } },
  { id: "b4", name: "Clipwise", domain: "clipwise.co", clickCount: 7304, banner: { bg: "#FCE7F3", fg: "#831843", accent: "#F472B6" } },
  { id: "b5", name: "Studio Lab", domain: "studiolab.video", clickCount: 6951, banner: { bg: "#111827", fg: "#F9FAFB", accent: "#F97316" } },
  { id: "b6", name: "Kinetica", domain: "kinetica.ai", clickCount: 5720, banner: { bg: "#DBEAFE", fg: "#1E3A8A", accent: "#3B82F6" } },
  { id: "b7", name: "Mira Creates", domain: "youtube.com/@miracreates", clickCount: 4388, banner: { bg: "#7C2D12", fg: "#FFF7ED", accent: "#FDBA74" } },
  { id: "b8", name: "Dreamcut", domain: "dreamcut.studio", clickCount: 3902, banner: { bg: "#ECFCCB", fg: "#365314", accent: "#84CC16" } },
  { id: "b9", name: "Vidloom", domain: "vidloom.com", clickCount: 3245, banner: { bg: "#4C1D95", fg: "#FFFFFF", accent: "#C4B5FD" } },
  { id: "b10", name: "Pixel Drift", domain: "pixeldrift.tv", clickCount: 2617, banner: { bg: "#E5E5E5", fg: "#0A0A0A", accent: "#A3A3A3" } },
  { id: "b11", name: "Scene Engine", domain: "sceneengine.ai", clickCount: 1980, banner: { bg: "#164E63", fg: "#ECFEFF", accent: "#22D3EE" } },
  { id: "b12", name: "Avatarly", domain: "avatarly.app", clickCount: 1433, banner: { bg: "#FFEDD5", fg: "#7C2D12", accent: "#FB923C" } },
].map((box) => ({ ...box, url: `https://example.com/?box=${box.id}` }));

export const articles: Article[] = [
  {
    slug: "choosing-an-ai-video-generator",
    title: "How to choose an AI video generator in 2026",
    excerpt:
      "Text-to-video, image-to-video, avatars or editing — a practical checklist for picking the right tool for your project.",
    publishedAt: "2026-11-12",
    body: [
      "AI video tools now cover very different jobs. Some turn a text prompt into a short clip, others animate a still image, and others put a talking avatar on screen.",
      "Start with the output you need. If you publish short social clips, look at clip length, aspect ratios and how well the tool keeps a character consistent between shots.",
      "Then check licensing. Read who owns the generated footage and whether commercial use is allowed on the plan you are on.",
      "Finally, try two or three tools with the same prompt. Side-by-side results tell you more than any feature list.",
    ],
  },
  {
    slug: "prompting-for-consistent-characters",
    title: "Prompting for consistent characters across shots",
    excerpt:
      "Reference images, fixed descriptors and seed control: techniques creators use to keep the same character in every scene.",
    publishedAt: "2026-11-05",
    body: [
      "Character drift is the most common complaint from creators working with generated video.",
      "Write one fixed description of the character and reuse it word for word in every prompt. Small wording changes produce visible differences.",
      "Where the tool supports it, attach a reference image and keep the seed constant while you change only the action in the prompt.",
    ],
  },
  {
    slug: "ai-video-for-small-businesses",
    title: "Five ways small businesses use AI video",
    excerpt:
      "Product demos, explainer clips, localised ads and more — where AI video saves time for small teams.",
    publishedAt: "2026-10-28",
    body: [
      "Small teams rarely have a video budget, which is where AI tools help most.",
      "Common uses include short product demos, explainer clips for a landing page, the same ad voiced in several languages, and quick social posts built from existing photos.",
    ],
  },
];

export function getArticle(slug: string) {
  return articles.find((article) => article.slug === slug);
}

const numberFormat = new Intl.NumberFormat("en-US");

export function formatCount(value: number) {
  return numberFormat.format(value);
}

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
