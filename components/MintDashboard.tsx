"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Chain = "all" | "robinhood" | "ethereum";
type Mint = {
  id: string;
  chain: "robinhood" | "ethereum";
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

type MintApiResponse = {
  configured: boolean;
  source: "opensea";
  mints: Mint[];
  fetchedAt: number;
  error?: string;
};

const seedMints: Mint[] = [
  {
    id: "demo-1",
    chain: "robinhood",
    collection: "Robin Citizens",
    itemName: "Robin Citizen #204",
    contractAddress: "0x3dd8...7f19",
    tokenId: "204",
    minter: "0x91ac...44ee",
    mintPriceEth: 0.0042,
    paymentSymbol: "ETH",
    quantity: 2,
    txHash: "",
    timestamp: Date.now() - 12000,
    tokenStandard: "ERC721",
    imageUrl: "",
    openseaUrl: "",
  },
  {
    id: "demo-2",
    chain: "ethereum",
    collection: "Ether Arcade",
    itemName: "Arcade Pass #551",
    contractAddress: "0x8fa4...0b72",
    tokenId: "551",
    minter: "0x114b...97c1",
    mintPriceEth: 0.018,
    paymentSymbol: "ETH",
    quantity: 1,
    txHash: "",
    timestamp: Date.now() - 29000,
    tokenStandard: "ERC721",
    imageUrl: "",
    openseaUrl: "",
  },
  {
    id: "demo-3",
    chain: "robinhood",
    collection: "Green Room Pass",
    itemName: "Green Room Pass",
    contractAddress: "0xb902...1aa8",
    tokenId: "18",
    minter: "0x62ff...30b9",
    mintPriceEth: 0,
    paymentSymbol: "ETH",
    quantity: 4,
    txHash: "",
    timestamp: Date.now() - 49000,
    tokenStandard: "ERC1155",
    imageUrl: "",
    openseaUrl: "",
  },
];

const chainLabel = {
  robinhood: "Robinhood",
  ethereum: "Ethereum",
} as const;

function short(value: string) {
  if (value.length < 14) return value;
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function age(timestamp: number) {
  const seconds = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return `${Math.floor(seconds / 3600)}h`;
}

function mintPrice(mint: Mint) {
  if (mint.mintPriceEth <= 0) return "FREE";
  return `${mint.mintPriceEth.toFixed(mint.mintPriceEth < 0.01 ? 4 : 3)} ${mint.paymentSymbol || "ETH"}`;
}

export default function MintDashboard() {
  const [chain, setChain] = useState<Chain>("all");
  const [mints, setMints] = useState<Mint[]>(seedMints);
  const [connected, setConnected] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clock, setClock] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setClock((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadMints = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);

    try {
      const response = await fetch(`/api/mints?chain=${chain}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const data = (await response.json()) as MintApiResponse;

      setConfigured(data.configured);
      if (!response.ok) throw new Error(data.error || "Could not load OpenSea mint events.");

      setConnected(true);
      setError("");
      if (Array.isArray(data.mints)) setMints(data.mints);
    } catch (requestError) {
      setConnected(false);
      setError(requestError instanceof Error ? requestError.message : "OpenSea request failed.");
    } finally {
      setLoading(false);
    }
  }, [chain]);

  useEffect(() => {
    void loadMints();
    const timer = window.setInterval(() => void loadMints(true), 12_000);
    return () => window.clearInterval(timer);
  }, [loadMints]);

  const filtered = useMemo(
    () => mints.filter((mint) => chain === "all" || mint.chain === chain),
    [mints, chain],
  );

  const stats = useMemo(() => {
    const recent = filtered.filter((mint) => Date.now() - mint.timestamp < 300000);
    const wallets = new Set(recent.map((mint) => mint.minter)).size;
    const volume = recent.reduce((sum, mint) => sum + mint.mintPriceEth * mint.quantity, 0);
    const minted = recent.reduce((sum, mint) => sum + mint.quantity, 0);
    return { wallets, volume, minted };
  }, [filtered, clock]);

  const statusText = configured === false
    ? "Add your OpenSea API key in Vercel"
    : connected
      ? "OpenSea live feed connected"
      : error
        ? "OpenSea feed reconnecting"
        : "Connecting to OpenSea";

  return (
    <section className="dashboard-wrap">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark"><span /><span /><span /></div>
          <div>
            <strong>OPENMINTZ</strong>
            <small>Live mint intelligence</small>
          </div>
        </div>

        <div className="network-status" title={error || statusText}>
          <span className={connected ? "status-dot online" : "status-dot demo"} />
          {statusText}
        </div>
      </header>

      <div className="hero-copy">
        <p className="eyebrow">ROBINHOOD + ETHEREUM</p>
        <h1>Watch NFT mints<br />come alive.</h1>
        <p className="hero-subcopy">
          OpenSea mint activity for Robinhood Chain and Ethereum, refreshed automatically every few seconds.
        </p>
      </div>

      <aside className="mint-panel">
        <div className="panel-topline">
          <div>
            <span className="panel-kicker">LIVE NOW</span>
            <h2>Mint stream</h2>
          </div>
          <button className="pulse-pill refresh-button" type="button" onClick={() => void loadMints()} disabled={loading}>
            <span /> {loading ? "loading" : "refresh"}
          </button>
        </div>

        <div className="chain-tabs" role="tablist" aria-label="Filter mints by chain">
          {(["all", "robinhood", "ethereum"] as Chain[]).map((item) => (
            <button
              key={item}
              className={chain === item ? "active" : ""}
              onClick={() => setChain(item)}
              type="button"
            >
              {item === "all" ? "All" : chainLabel[item]}
            </button>
          ))}
        </div>

        <div className="stats-row">
          <div><span>5m mints</span><strong>{stats.minted}</strong></div>
          <div><span>Wallets</span><strong>{stats.wallets}</strong></div>
          <div><span>Volume</span><strong>{stats.volume.toFixed(3)} ETH</strong></div>
        </div>

        <div className="mint-list">
          {!loading && configured !== false && filtered.length === 0 ? (
            <div className="empty-feed">
              <strong>No recent mints found</strong>
              <span>The feed will refresh automatically.</span>
            </div>
          ) : null}

          {configured === false ? (
            <div className="empty-feed setup-feed">
              <strong>OpenSea key needed</strong>
              <span>Add OPENSEA_API_KEY in Vercel, then redeploy.</span>
            </div>
          ) : null}

          {filtered.slice(0, 20).map((mint, index) => {
            const content = (
              <>
                <div className={`collection-avatar ${mint.chain}`}>
                  {mint.imageUrl ? <img src={mint.imageUrl} alt="" /> : <span>{mint.collection.slice(0, 1)}</span>}
                </div>
                <div className="mint-main">
                  <div className="mint-title-line">
                    <h3>{mint.collection}</h3>
                    <span className={`chain-chip ${mint.chain}`}>{chainLabel[mint.chain]}</span>
                  </div>
                  <p>{mint.quantity} minted by {short(mint.minter)} · {mint.tokenStandard}</p>
                </div>
                <div className="mint-price">
                  <strong>{mintPrice(mint)}</strong>
                  <span>{age(mint.timestamp)}</span>
                </div>
              </>
            );

            return mint.openseaUrl ? (
              <a
                className="mint-row mint-row-link"
                href={mint.openseaUrl}
                target="_blank"
                rel="noreferrer"
                key={mint.id}
                style={{ animationDelay: `${index * 45}ms` }}
                title={`Open ${mint.itemName} on OpenSea`}
              >
                {content}
              </a>
            ) : (
              <article className="mint-row" key={mint.id} style={{ animationDelay: `${index * 45}ms` }}>
                {content}
              </article>
            );
          })}
        </div>
      </aside>

      <footer className="world-hint">
        <span className="drag-icon">↔</span>
        Animated world background · OpenSea data stays server-side on Vercel
      </footer>
    </section>
  );
}
