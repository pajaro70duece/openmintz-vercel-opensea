export type SupportedChain = "ethereum" | "robinhood";

export type Mint = {
  id: string;
  chain: SupportedChain;
  collection: string;
  itemName: string;
  contractAddress: string;
  tokenId: string;
  minter: string;
  mintPriceEth: number;
  paymentSymbol: string;
  quantity: number;
  txHash: string;
  timestamp: number;
  tokenStandard: "ERC721" | "ERC1155";
  imageUrl: string;
  openseaUrl: string;
};

type OpenSeaPayment = {
  quantity?: string;
  decimals?: number;
  symbol?: string;
};

type OpenSeaNft = {
  identifier?: string;
  collection?: string;
  contract?: string;
  token_standard?: string;
  name?: string;
  image_url?: string;
  display_image_url?: string;
  opensea_url?: string;
};

type OpenSeaEvent = {
  event_type?: string;
  event_timestamp?: number;
  transaction?: string;
  chain?: string;
  payment?: OpenSeaPayment;
  quantity?: number;
  from_address?: string;
  to_address?: string;
  buyer?: string;
  seller?: string;
  maker?: string;
  taker?: string;
  nft?: OpenSeaNft;
  asset?: OpenSeaNft;
};

type OpenSeaEventsResponse = {
  asset_events?: OpenSeaEvent[];
  next?: string | { value?: string } | null;
};

const OPENSEA_EVENTS_URL = "https://api.opensea.io/api/v2/events";
const SUPPORTED = new Set<SupportedChain>(["ethereum", "robinhood"]);

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function formatCollectionSlug(slug: string): string {
  if (!slug) return "Unknown collection";
  return slug
    .split(/[-_]/g)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function normalizeChain(value: unknown): SupportedChain | null {
  const chain = cleanText(value).toLowerCase();
  return SUPPORTED.has(chain as SupportedChain) ? (chain as SupportedChain) : null;
}

function nativePrice(payment: OpenSeaPayment | undefined): { amount: number; symbol: string } {
  if (!payment?.quantity) return { amount: 0, symbol: "ETH" };

  const decimals = Number.isFinite(payment.decimals) ? Number(payment.decimals) : 18;
  const symbol = cleanText(payment.symbol).toUpperCase() || "ETH";

  try {
    const divisor = 10 ** Math.min(Math.max(decimals, 0), 30);
    const amount = Number(payment.quantity) / divisor;
    return { amount: Number.isFinite(amount) ? amount : 0, symbol };
  } catch {
    return { amount: 0, symbol };
  }
}

function normalizeStandard(value: unknown): "ERC721" | "ERC1155" {
  return cleanText(value).toLowerCase() === "erc1155" ? "ERC1155" : "ERC721";
}

function normalizeTimestamp(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return Date.now();
  return parsed > 10_000_000_000 ? parsed : parsed * 1000;
}

function normalizeEvent(event: OpenSeaEvent): Mint | null {
  if (cleanText(event.event_type).toLowerCase() !== "mint") return null;

  const chain = normalizeChain(event.chain);
  if (!chain) return null;

  const nft = event.nft ?? event.asset ?? {};
  const contractAddress = cleanText(nft.contract).toLowerCase();
  const tokenId = cleanText(nft.identifier);
  const txHash = cleanText(event.transaction).toLowerCase();
  const timestamp = normalizeTimestamp(event.event_timestamp);
  const quantity = Math.max(1, Number(event.quantity) || 1);
  const price = nativePrice(event.payment);
  const minter = cleanText(event.to_address || event.buyer || event.taker || event.maker).toLowerCase();
  const collectionSlug = cleanText(nft.collection);
  const itemName = cleanText(nft.name);

  const fallbackId = [chain, contractAddress, tokenId, timestamp, minter].join(":");

  return {
    id: txHash ? `${chain}:${txHash}:${contractAddress}:${tokenId}` : fallbackId,
    chain,
    collection: formatCollectionSlug(collectionSlug || itemName || contractAddress.slice(2, 8)),
    itemName: itemName || `Token #${tokenId || "?"}`,
    contractAddress: contractAddress || "0xunknown",
    tokenId,
    minter: minter || "0xunknown",
    mintPriceEth: price.amount,
    paymentSymbol: price.symbol,
    quantity,
    txHash: txHash || "",
    timestamp,
    tokenStandard: normalizeStandard(nft.token_standard),
    imageUrl: cleanText(nft.display_image_url || nft.image_url),
    openseaUrl: cleanText(nft.opensea_url),
  };
}

async function fetchChainEvents(chain: SupportedChain, apiKey: string): Promise<OpenSeaEvent[]> {
  const after = Math.floor(Date.now() / 1000) - 60 * 60;
  const url = new URL(OPENSEA_EVENTS_URL);
  url.searchParams.append("event_type", "mint");
  url.searchParams.set("chain", chain);
  url.searchParams.set("after", String(after));
  url.searchParams.set("limit", "200");

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "X-API-KEY": apiKey,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`OpenSea ${chain} request failed (${response.status})${body ? `: ${body.slice(0, 180)}` : ""}`);
  }

  const data = (await response.json()) as OpenSeaEventsResponse;
  return Array.isArray(data.asset_events) ? data.asset_events : [];
}

export async function getLatestMints(apiKey: string): Promise<Mint[]> {
  const results = await Promise.allSettled([
    fetchChainEvents("robinhood", apiKey),
    fetchChainEvents("ethereum", apiKey),
  ]);

  const rawEvents = results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  const errors = results
    .filter((result): result is PromiseRejectedResult => result.status === "rejected")
    .map((result) => result.reason instanceof Error ? result.reason.message : String(result.reason));

  if (!rawEvents.length && errors.length) {
    throw new Error(errors.join(" | "));
  }

  const unique = new Map<string, Mint>();
  for (const event of rawEvents) {
    const mint = normalizeEvent(event);
    if (mint) unique.set(mint.id, mint);
  }

  return [...unique.values()]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 200);
}
