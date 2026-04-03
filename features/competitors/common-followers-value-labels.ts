const EXACT_LABEL_OVERRIDES: Record<string, string> = {
  "ai_agent": "AI Agent",
  "alpha_hunter": "Alpha Hunter",
  "bizdev/partnerships": "BizDev/Partnerships",
  "community/devrel": "Community/DevRel",
  "crypto_retail": "Crypto Retail",
  "degen_meme": "Degen Meme",
  "degen_utility": "Degen Utility",
  "educators/researcher": "Academia",
  "engineering/builder": "Engineering/Builder",
  "founder/ceo": "Founder/CEO",
  "investor/vc": "Investor/VC",
  "marketing/cmo": "Marketing/CMO",
  "news_outlet": "News Outlet",
  "non_crypto": "Non Crypto",
  "operations/finance": "Operations/Finance",
  "prediction_market": "Prediction Market",
  "project_member": "Project Member",
  "project_nft": "Project NFT",
  "research/analyst": "Research/Analyst",
  "security/auditor": "Security/Auditor",
  "support/customer": "Support/Customer",
};

const TOKEN_OVERRIDES: Record<string, string> = {
  ai: "AI",
  api: "API",
  cex: "CEX",
  ceo: "CEO",
  cfo: "CFO",
  cmo: "CMO",
  coo: "COO",
  cto: "CTO",
  defi: "DeFi",
  devrel: "DevRel",
  evm: "EVM",
  kol: "KOL",
  l1: "L1",
  l2: "L2",
  nft: "NFT",
  rwa: "RWA",
  tge: "TGE",
  ui: "UI",
  ux: "UX",
  vc: "VC",
  web3: "Web3",
};

function formatToken(token: string): string {
  const lower = token.toLowerCase();
  const override = TOKEN_OVERRIDES[lower];
  if (override) return override;
  if (!token) return token;
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function formatSegment(segment: string): string {
  const pieces = segment.split(/[_\-\s]+/).filter(Boolean);
  if (!pieces.length) return segment;
  return pieces.map(formatToken).join(" ");
}

export function formatCommonFollowersFacetValue(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return value;

  const lower = trimmed.toLowerCase();
  const exact = EXACT_LABEL_OVERRIDES[lower];
  if (exact) return exact;

  return lower
    .split("/")
    .map((segment) => formatSegment(segment))
    .join("/");
}
