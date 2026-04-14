import { useState, useRef, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TrendDown,
  TrendUp,
  Users,
  Warning,
  ArrowLeft,
  CalendarBlank,
  ChartBar,
  UploadSimple,
  Spinner,
  CheckCircle,
  Info,
  MagnifyingGlass,
  X,
  IdentificationBadge,
  FileText,
} from "@phosphor-icons/react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
const API = `${BACKEND_URL}/api`;

// ── Palette ────────────────────────────────────────────────────────────────────
const C = {
  AGA:      "hsl(210, 100%, 60%)",
  A2P:      "hsl(150, 60%, 40%)",
  Courtiers:"hsl(40, 100%, 50%)",
  CGP:      "hsl(280, 60%, 55%)",
  N1:       "hsl(280, 60%, 55%)",
  N2:       "hsl(195, 80%, 55%)",
  N3:       "hsl(15, 80%, 55%)",
  prev:     "hsl(215, 20%, 35%)",
  debit:    "hsl(0, 70%, 50%)",
  iban:     "hsl(40, 100%, 50%)",
};

const NET_COLORS = Object.values(C).slice(0, 7);

const tooltipStyle = {
  backgroundColor: "hsl(222 47% 9%)",
  border: "1px solid hsl(222 47% 15%)",
  borderRadius: "2px",
  fontSize: "11px",
};

// ── Small helpers ──────────────────────────────────────────────────────────────
const fmtK = (n) =>
  n == null ? "—" : `${Math.abs(n).toLocaleString("fr-FR")}k€`;

const fmtPct = (v) =>
  v == null ? null : (
    <span className={v < 0 ? "text-destructive" : "text-accent"}>
      {v > 0 ? "+" : ""}{v}%
    </span>
  );

const SectionTitle = ({ icon: Icon, label, sub }) => (
  <div className="flex items-center gap-3 mb-4">
    <div className="h-8 w-8 rounded bg-secondary flex items-center justify-center border border-border">
      <Icon className="h-4 w-4 text-accent" weight="bold" />
    </div>
    <div>
      <h2 className="font-serif text-xl font-bold">{label}</h2>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  </div>
);

const KPI = ({ label, value, sub, icon: Icon, trend, color }) => (
  <Card className="border border-border">
    <CardContent className="p-4">
      <div className="flex items-start justify-between">
        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 max-w-[80%]">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground mt-0.5" />}
      </div>
      <p className="text-2xl font-semibold tracking-tight" style={color ? { color } : {}}>
        {value}
      </p>
      {(trend != null || sub) && (
        <div className="flex items-center gap-2 mt-1">
          {trend != null && (
            <span className={`flex items-center gap-1 text-xs font-medium ${trend < 0 ? "text-destructive" : "text-accent"}`}>
              {trend < 0 ? <TrendDown className="h-3 w-3" /> : <TrendUp className="h-3 w-3" />}
              {trend > 0 ? "+" : ""}{trend}%
            </span>
          )}
          {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
        </div>
      )}
    </CardContent>
  </Card>
);

// ── Upload zone ────────────────────────────────────────────────────────────────
function UploadZone({ onData, isLoading, setIsLoading }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const upload = useCallback(async (file) => {
    if (!file) return;
    const allowed = [".xlsx", ".xls", ".csv"];
    if (!allowed.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      toast.error("Format non supporté", { description: "Utilisez un fichier Excel (.xlsx, .xls) ou CSV." });
      return;
    }
    setIsLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await axios.post(`${API}/commission-upload`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onData(res.data, file.name);
      toast.success("Fichier chargé", { description: `${res.data.row_count.toLocaleString()} lignes analysées.` });
    } catch (err) {
      toast.error("Erreur de chargement", { description: err.response?.data?.detail || "Veuillez réessayer." });
    } finally {
      setIsLoading(false);
    }
  }, [onData, setIsLoading]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    upload(e.dataTransfer.files[0]);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`
          w-full max-w-lg border-2 border-dashed rounded cursor-pointer
          flex flex-col items-center justify-center gap-4 py-16 px-8
          transition-colors
          ${dragging ? "border-accent bg-accent/10" : "border-border hover:border-accent/50 hover:bg-secondary/30"}
        `}
        data-testid="commission-upload-zone"
      >
        {isLoading ? (
          <Spinner className="h-10 w-10 text-accent animate-spin" />
        ) : (
          <UploadSimple className="h-10 w-10 text-muted-foreground" />
        )}
        <div className="text-center">
          <p className="font-medium text-sm">
            {isLoading ? "Analyse en cours…" : "Déposez votre fichier ici"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Excel (.xlsx, .xls) ou CSV · glisser-déposer ou cliquer
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => upload(e.target.files[0])}
          data-testid="commission-file-input"
        />
      </div>

      {/* Format hint */}
      <div className="mt-6 w-full max-w-lg rounded border border-border bg-secondary/30 p-4 text-xs space-y-2">
        <p className="flex items-center gap-1.5 font-medium text-muted-foreground uppercase tracking-wider">
          <Info className="h-3.5 w-3.5" />
          Colonnes reconnues automatiquement
        </p>
        <div className="grid grid-cols-2 gap-1 text-muted-foreground">
          <span><span className="text-foreground font-medium">Réseau</span> — reseau, canal, réseau</span>
          <span><span className="text-foreground font-medium">Montant</span> — montant, commission</span>
          <span><span className="text-foreground font-medium">Période</span> — mois, date, periode</span>
          <span><span className="text-foreground font-medium">Produit</span> — produit, gamme</span>
          <span><span className="text-foreground font-medium">Statut</span> — statut, etat</span>
          <span><span className="text-foreground font-medium">IBAN</span> — iban, bic_iban, rib</span>
        </div>
      </div>
    </div>
  );
}

// ── Search panel ──────────────────────────────────────────────────────────────
function SearchPanel({ commissionId, colMap, onClose }) {
  const [query, setQuery]       = useState("");
  const [field, setField]       = useState("auto");
  const [result, setResult]     = useState(null);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const canSearchPtf = !!colMap?.num_ptf;
  const canSearchMat = !!colMap?.matricule;

  const search = useCallback(async (q = query) => {
    const trimmed = q.trim();
    if (!trimmed || !commissionId) return;
    setSearching(true);
    try {
      const res = await axios.get(`${API}/commission-search/${commissionId}`, {
        params: { query: trimmed, field },
      });
      setResult(res.data);
    } catch (err) {
      toast.error("Erreur de recherche", { description: err.response?.data?.detail || "Réessayez." });
      setResult(null);
    } finally {
      setSearching(false);
    }
  }, [query, field, commissionId]);

  const onKey = (e) => { if (e.key === "Enter") search(); };

  const summary = result?.summary || {};
  const rows    = result?.rows    || [];

  // Format a value for display
  const fmt = (v) => {
    if (v == null) return "—";
    if (Array.isArray(v)) return v.length === 1 ? v[0] : v.slice(0, 5).join(", ") + (v.length > 5 ? ` +${v.length - 5}` : "");
    if (typeof v === "object") return Object.entries(v).map(([k, n]) => `${k}: ${n}`).join(" · ");
    return String(v);
  };

  return (
    <div className="border-b border-border bg-secondary/20 px-6 py-5" data-testid="search-panel">
      <div className="max-w-[1400px] mx-auto">
        {/* Header row */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-base font-bold flex items-center gap-2">
            <MagnifyingGlass className="h-4 w-4 text-accent" />
            Recherche par identifiant
          </h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground" data-testid="search-close-btn">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search bar */}
        <div className="flex gap-2 flex-wrap">
          {/* Field selector */}
          <div className="flex items-center gap-1 p-1 bg-secondary rounded border border-border">
            <button
              onClick={() => setField("auto")}
              className={`px-2 py-1 text-xs rounded transition-colors ${field === "auto" ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              data-testid="search-field-auto"
            >
              Auto
            </button>
            {canSearchPtf && (
              <button
                onClick={() => setField("num_ptf")}
                className={`px-2 py-1 text-xs rounded transition-colors ${field === "num_ptf" ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                data-testid="search-field-ptf"
              >
                N° PTF
              </button>
            )}
            {canSearchMat && (
              <button
                onClick={() => setField("matricule")}
                className={`px-2 py-1 text-xs rounded transition-colors ${field === "matricule" ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                data-testid="search-field-matricule"
              >
                Matricule
              </button>
            )}
          </div>

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder={
              field === "num_ptf"    ? "Entrez un numéro de portefeuille…" :
              field === "matricule"  ? "Entrez un matricule…" :
              "Entrez un num_ptf ou matricule…"
            }
            className="flex-1 min-w-[200px] bg-background border border-border rounded px-3 py-1.5 text-sm outline-none focus:border-accent"
            data-testid="search-input"
          />
          <Button
            size="sm"
            onClick={() => search()}
            disabled={searching || !query.trim()}
            className="bg-accent hover:bg-accent/90"
            data-testid="search-btn"
          >
            {searching ? <Spinner className="h-4 w-4 animate-spin" /> : <MagnifyingGlass className="h-4 w-4" />}
            <span className="ml-1">Rechercher</span>
          </Button>
        </div>

        {/* Results */}
        {result && (
          <div className="mt-4">
            {!result.found ? (
              <p className="text-sm text-muted-foreground">
                Aucun résultat pour <span className="font-mono text-foreground">{result.query}</span>.
              </p>
            ) : (
              <div className="space-y-4">
                {/* Summary cards */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  <CheckCircle className="h-3.5 w-3.5 text-accent" />
                  <span>
                    <span className="font-mono text-foreground font-medium">{result.query}</span>
                    {" · "}{result.nb_total} ligne{result.nb_total > 1 ? "s" : ""} trouvée{result.nb_total > 1 ? "s" : ""}
                    {summary.nom && <> · <span className="text-foreground font-medium">{fmt(summary.nom)}</span></>}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {summary.total_commission != null && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Commission totale</p>
                      <p className="font-semibold text-accent">{summary.total_commission.toLocaleString("fr-FR")} €</p>
                    </div>
                  )}
                  {summary.total_prime != null && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Prime totale</p>
                      <p className="font-semibold">{summary.total_prime.toLocaleString("fr-FR")} €</p>
                    </div>
                  )}
                  {summary.taux_moyen != null && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Taux moyen</p>
                      <p className="font-semibold">{(summary.taux_moyen * 100).toFixed(2)} %</p>
                    </div>
                  )}
                  {summary.reseau && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Réseau</p>
                      <p className="font-semibold">{fmt(summary.reseau)}</p>
                    </div>
                  )}
                  {summary.iban && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">IBAN</p>
                      <p className="font-semibold font-mono text-xs truncate">{fmt(summary.iban)}</p>
                    </div>
                  )}
                  {summary.produits && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Produit(s)</p>
                      <p className="font-semibold text-xs">{fmt(summary.produits)}</p>
                    </div>
                  )}
                  {summary.statuts && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Statut paiement</p>
                      <p className="font-semibold text-xs">{fmt(summary.statuts)}</p>
                    </div>
                  )}
                  {summary.agence && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Agence</p>
                      <p className="font-semibold text-xs">{fmt(summary.agence)}</p>
                    </div>
                  )}
                  {summary.periodes && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Période(s)</p>
                      <p className="font-semibold text-xs">{fmt(summary.periodes)}</p>
                    </div>
                  )}
                  {summary.references && (
                    <div className="rounded border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground mb-1">Référence(s)</p>
                      <p className="font-semibold text-xs">{fmt(summary.references)}</p>
                    </div>
                  )}
                </div>

                {/* Raw rows table */}
                {rows.length > 0 && (
                  <div className="overflow-x-auto border border-border rounded" data-testid="search-results-table">
                    <table className="w-full text-xs">
                      <thead className="bg-secondary/50">
                        <tr>
                          {result.columns.map((col) => (
                            <th key={col} className="text-left py-2 px-3 text-muted-foreground font-medium whitespace-nowrap border-b border-border">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, i) => (
                          <tr key={i} className={`border-b border-border last:border-0 ${i % 2 === 0 ? "" : "bg-secondary/20"}`}>
                            {result.columns.map((col) => (
                              <td key={col} className="py-1.5 px-3 whitespace-nowrap">
                                {row[col] != null ? String(row[col]) : <span className="text-muted-foreground/50">—</span>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {result.nb_total > rows.length && (
                      <p className="text-xs text-muted-foreground text-center py-2 border-t border-border">
                        {rows.length} sur {result.nb_total} lignes affichées
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main dashboard ─────────────────────────────────────────────────────────────
export function CommissionDashboard() {
  const navigate = useNavigate();
  const [data, setData]           = useState(null);
  const [filename, setFilename]   = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("all");
  const [showSearch, setShowSearch]       = useState(false);

  const onData = (d, name) => { setData(d); setFilename(name); };

  const sections = [
    { id: "all",    label: "Vue complète" },
    { id: "month",  label: "Commissions du mois" },
    { id: "annual", label: "Commissions annuelles" },
    { id: "failed", label: "Paiements en échec" },
  ];
  const show = (id) => activeSection === "all" || activeSection === id;

  // ── Derived data from API ──────────────────────────────────────────────────
  const kpis           = data?.kpis            || {};
  const netTable       = data?.network_table   || [];
  const monthComp      = data?.monthly_comparison || [];
  const pieAmt         = data?.pie_amount      || [];
  const pieDist        = data?.pie_distrib     || [];
  const annualMonthly  = data?.annual_monthly  || [];
  const byProduct      = data?.annual_by_product || [];
  const failDebitTable = data?.failed_debit_table || [];
  const failIbanTable  = data?.failed_iban_table  || [];
  const failDebitHist  = data?.failed_debit_history || [];
  const failIbanHist   = data?.failed_iban_history  || [];
  const periodLabel    = data?.period_label || "Période en cours";
  const detected       = data?.detected_columns || {};

  // Networks present in data
  const activeNets = netTable.filter((r) => !r.isTotal).map((r) => r.reseau);

  // Total row
  const totalRow = netTable.find((r) => r.isTotal) || {};

  // Product totals row
  const productTotal = byProduct.reduce(
    (acc, row) => {
      Object.entries(row).forEach(([k, v]) => {
        if (k !== "produit" && typeof v === "number") acc[k] = (acc[k] || 0) + v;
      });
      return acc;
    },
    {}
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Page Header */}
      <div className="border-b border-border px-6 py-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              data-testid="back-btn"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour
            </button>
            <div className="w-px h-5 bg-border" />
            <div>
              <h1 className="font-serif text-2xl font-bold">
                Rémunération des apporteurs d&apos;affaires
              </h1>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                <CalendarBlank className="h-3 w-3" />
                {filename ? (
                  <span className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3 text-accent" />
                    {filename}
                    {periodLabel && <> · {periodLabel}</>}
                    <> · {data?.row_count?.toLocaleString("fr-FR")} lignes</>
                  </span>
                ) : (
                  "En attente d'un fichier — Rapport d'activités"
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {data && (
              <>
                <Button
                  variant={showSearch ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowSearch((s) => !s)}
                  data-testid="toggle-search-btn"
                  className={showSearch ? "bg-accent hover:bg-accent/90" : ""}
                >
                  <MagnifyingGlass className="h-4 w-4 mr-1" />
                  Rechercher
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setData(null); setFilename(null); setShowSearch(false); }}
                  data-testid="change-file-btn"
                >
                  <UploadSimple className="h-4 w-4 mr-1" />
                  Changer de fichier
                </Button>
              </>
            )}
            <Badge variant="outline" className="text-xs border-accent/30 text-accent">
              Rapport d&apos;activités
            </Badge>
          </div>
        </div>

        {/* Detected columns chips */}
        {data && Object.values(detected).some(Boolean) && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {Object.entries(detected).filter(([, v]) => v).map(([key, col]) => (
              <span key={key} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-secondary border border-border text-muted-foreground">
                <span className="text-accent font-medium capitalize">{key}</span> → {col}
              </span>
            ))}
          </div>
        )}

        {/* Section tabs — only when data loaded */}
        {data && (
          <div className="flex items-center gap-1 mt-4">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                data-testid={`tab-${s.id}`}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors border ${
                  activeSection === s.id
                    ? "bg-secondary text-foreground border-border"
                    : "text-muted-foreground border-transparent hover:border-border hover:text-foreground"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Search panel (sticky below header when open) ───────────────────── */}
      {data && showSearch && (
        <SearchPanel
          commissionId={data.commission_id}
          colMap={data.col_map}
          onClose={() => setShowSearch(false)}
        />
      )}

      {/* ── Upload state ───────────────────────────────────────────────────── */}
      {!data && (
        <UploadZone onData={onData} isLoading={isLoading} setIsLoading={setIsLoading} />
      )}

      {/* ── Dashboard ─────────────────────────────────────────────────────── */}
      {data && (
        <div className="p-6 space-y-10 max-w-[1400px] mx-auto">

          {/* ── SECTION 1: Commissions du mois ─────────────────────────────── */}
          {show("month") && (
            <section data-testid="section-month">
              <SectionTitle icon={ChartBar} label={`1 — Commissions versées · ${periodLabel}`} sub="Données en k€" />

              {/* KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <KPI
                  label="Total commissions versées"
                  value={fmtK(kpis.total_montant)}
                  trend={kpis.total_var}
                  sub="vs période N-1"
                />
                <KPI
                  label="Nb distributeurs commissionnés"
                  value={kpis.total_nb?.toLocaleString("fr-FR") ?? "—"}
                  icon={Users}
                />
                {activeNets.slice(0, 2).map((net) => (
                  <KPI
                    key={net}
                    label={`Commissions ${net}`}
                    value={fmtK(kpis.by_reseau?.[net]?.montant)}
                    trend={kpis.by_reseau?.[net]?.var}
                    color={C[net]}
                  />
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Grouped bar */}
                <Card className="border border-border lg:col-span-2">
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-sm font-medium">
                      Comparaison période N-1 / N par réseau (k€)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    {monthComp.length > 0 ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={monthComp} barCategoryGap="30%">
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 47% 15%)" />
                          <XAxis dataKey="reseau" fontSize={11} stroke="hsl(215 20% 65%)" />
                          <YAxis fontSize={10} stroke="hsl(215 20% 65%)" />
                          <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [`${Number(v).toLocaleString("fr-FR")}k€`, n]} />
                          <Legend wrapperStyle={{ fontSize: "11px" }} />
                          {activeNets.map((net, i) => (
                            <Bar key={net} dataKey={net} fill={C[net] || NET_COLORS[i]} radius={[2, 2, 0, 0]} />
                          ))}
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-xs text-muted-foreground py-20 text-center">Aucune donnée de comparaison disponible</p>
                    )}
                  </CardContent>
                </Card>

                {/* Summary table */}
                <Card className="border border-border">
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-sm font-medium">Synthèse par réseau</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <table className="w-full text-xs" data-testid="network-table">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-2 px-4 text-muted-foreground font-medium">Réseau</th>
                          <th className="text-right py-2 px-3 text-muted-foreground font-medium">Nb</th>
                          <th className="text-right py-2 px-3 text-muted-foreground font-medium">Montant</th>
                          <th className="text-right py-2 px-4 text-muted-foreground font-medium">Var.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {netTable.map((row) => (
                          <tr
                            key={row.reseau}
                            className={`border-b border-border last:border-0 ${row.isTotal ? "bg-secondary/50 font-semibold" : "hover:bg-secondary/30"}`}
                          >
                            <td className="py-2 px-4">
                              {!row.isTotal && C[row.reseau] && (
                                <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ backgroundColor: C[row.reseau] }} />
                              )}
                              {row.reseau}
                            </td>
                            <td className="text-right py-2 px-3">{row.nb?.toLocaleString("fr-FR")}</td>
                            <td className="text-right py-2 px-3">{fmtK(row.montant)}</td>
                            <td className="text-right py-2 px-4">{fmtPct(row.var) ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              </div>

              {/* Pie charts */}
              {(pieAmt.length > 0 || pieDist.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  {pieAmt.length > 0 && (
                    <Card className="border border-border">
                      <CardHeader className="py-3 px-4">
                        <CardTitle className="text-sm font-medium">Répartition du montant par réseau</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <ResponsiveContainer width="100%" height={220}>
                          <PieChart>
                            <Pie data={pieAmt} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}
                              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}
                            >
                              {pieAmt.map((e, i) => <Cell key={i} fill={C[e.name] || NET_COLORS[i % NET_COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${Number(v).toLocaleString("fr-FR")}k€`, "Montant"]} />
                          </PieChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  )}
                  {pieDist.length > 0 && (
                    <Card className="border border-border">
                      <CardHeader className="py-3 px-4">
                        <CardTitle className="text-sm font-medium">Répartition des distributeurs par réseau</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <ResponsiveContainer width="100%" height={220}>
                          <PieChart>
                            <Pie data={pieDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}
                              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}
                            >
                              {pieDist.map((e, i) => <Cell key={i} fill={C[e.name] || NET_COLORS[i % NET_COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [Number(v).toLocaleString("fr-FR"), "Distributeurs"]} />
                          </PieChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </section>
          )}

          {/* ── SECTION 2: Commissions annuelles ───────────────────────────── */}
          {show("annual") && (
            <section data-testid="section-annual">
              <SectionTitle icon={CalendarBlank} label="2 — Commissions versées sur l'année" sub="Données en k€" />

              {annualMonthly.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Monthly bar */}
                    <Card className="border border-border">
                      <CardHeader className="py-3 px-4">
                        <CardTitle className="text-sm font-medium">Évolution mensuelle — N-1 vs N (k€)</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <ResponsiveContainer width="100%" height={260}>
                          <BarChart data={annualMonthly} barCategoryGap="25%">
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 47% 15%)" />
                            <XAxis dataKey="month" fontSize={10} stroke="hsl(215 20% 65%)" />
                            <YAxis fontSize={10} stroke="hsl(215 20% 65%)" tickFormatter={(v) => v != null ? `${v}k` : ""} />
                            <Tooltip contentStyle={tooltipStyle}
                              formatter={(v, n) => v != null ? [`${Number(v).toLocaleString("fr-FR")}k€`, n === "y22" ? "N-1" : "N"] : ["—", n === "y22" ? "N-1" : "N"]}
                            />
                            <Legend wrapperStyle={{ fontSize: "11px" }} formatter={(v) => v === "y22" ? "N-1" : "N (YTD)"} />
                            <Bar dataKey="y22" fill={C.prev} radius={[2, 2, 0, 0]} />
                            <Bar dataKey="y23" fill={C.AGA} radius={[2, 2, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    {/* Product pie */}
                    {byProduct.length > 0 && (
                      <Card className="border border-border">
                        <CardHeader className="py-3 px-4">
                          <CardTitle className="text-sm font-medium">Répartition par produit (k€)</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                          <ResponsiveContainer width="100%" height={260}>
                            <PieChart>
                              <Pie
                                data={byProduct.map((r) => ({ name: r.produit, value: r.total }))}
                                dataKey="value" nameKey="name" cx="50%" cy="50%"
                                innerRadius={50} outerRadius={90}
                                label={({ percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false}
                              >
                                {byProduct.map((_, i) => <Cell key={i} fill={NET_COLORS[i % NET_COLORS.length]} />)}
                              </Pie>
                              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${Number(v).toLocaleString("fr-FR")}k€`, "Montant"]} />
                              <Legend wrapperStyle={{ fontSize: "10px" }} />
                            </PieChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  {/* Product breakdown table */}
                  {byProduct.length > 0 && (
                    <Card className="border border-border mt-4">
                      <CardHeader className="py-3 px-4">
                        <CardTitle className="text-sm font-medium">Ventilation par réseau et par produit (k€)</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs" data-testid="product-table">
                            <thead>
                              <tr className="border-b border-border">
                                <th className="text-left py-2 px-4 text-muted-foreground font-medium">Produit</th>
                                {activeNets.map((net) => (
                                  <th key={net} className="text-right py-2 px-4 text-muted-foreground font-medium" style={{ color: C[net] }}>{net}</th>
                                ))}
                                <th className="text-right py-2 px-4 text-muted-foreground font-medium">TOTAL</th>
                              </tr>
                            </thead>
                            <tbody>
                              {byProduct.map((row) => (
                                <tr key={row.produit} className="border-b border-border last:border-0 hover:bg-secondary/30">
                                  <td className="py-2 px-4 font-medium">{row.produit}</td>
                                  {activeNets.map((net) => (
                                    <td key={net} className="text-right py-2 px-4">
                                      {row[net] > 0 ? Number(row[net]).toLocaleString("fr-FR") : "—"}
                                    </td>
                                  ))}
                                  <td className="text-right py-2 px-4 font-semibold">{Number(row.total).toLocaleString("fr-FR")}</td>
                                </tr>
                              ))}
                              <tr className="bg-secondary/50 font-semibold border-t border-border">
                                <td className="py-2 px-4">TOTAL</td>
                                {activeNets.map((net) => (
                                  <td key={net} className="text-right py-2 px-4">
                                    {productTotal[net] != null ? Number(productTotal[net]).toLocaleString("fr-FR") : "—"}
                                  </td>
                                ))}
                                <td className="text-right py-2 px-4">{productTotal.total != null ? Number(productTotal.total).toLocaleString("fr-FR") : "—"}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  Aucune colonne de date/période détectée — impossible de générer l'évolution annuelle.
                </p>
              )}
            </section>
          )}

          {/* ── SECTION 3: Paiements en échec ──────────────────────────────── */}
          {show("failed") && (
            <section data-testid="section-failed">
              <SectionTitle icon={Warning} label="3 — Commissionnement en échec" />

              <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 mb-6 text-sm">
                <p className="font-medium text-destructive flex items-center gap-2">
                  <Warning className="h-4 w-4" weight="fill" />
                  Deux motifs d&apos;échec de paiement :
                </p>
                <ul className="mt-2 ml-5 list-disc text-xs text-muted-foreground space-y-1">
                  <li>Compte de l&apos;apporteur en situation débitrice</li>
                  <li>Compte sans BIC IBAN valide enregistré</li>
                </ul>
              </div>

              {(failDebitTable.length > 0 || failIbanTable.length > 0) ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Debit */}
                  {failDebitTable.length > 0 && (
                    <Card className="border border-border border-l-4 border-l-destructive">
                      <CardHeader className="py-3 px-4">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-destructive" />
                          Comptes en situation débitrice
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        {failDebitHist.length > 0 && (
                          <ResponsiveContainer width="100%" height={180}>
                            <LineChart data={failDebitHist}>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 47% 15%)" />
                              <XAxis dataKey="month" fontSize={9} stroke="hsl(215 20% 65%)" angle={-30} textAnchor="end" height={40} />
                              <YAxis fontSize={10} stroke="hsl(215 20% 65%)" tickFormatter={(v) => `${v}k`} />
                              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}k€`, "Montant débiteur"]} />
                              <Line type="monotone" dataKey="montant" stroke={C.debit} strokeWidth={2} dot={{ r: 3 }} />
                            </LineChart>
                          </ResponsiveContainer>
                        )}
                        <table className="w-full text-xs mt-4 border-t border-border pt-2">
                          <thead>
                            <tr>
                              <th className="text-left py-1 px-2 text-muted-foreground">Réseau</th>
                              <th className="text-right py-1 px-2 text-muted-foreground">Comptes</th>
                              <th className="text-right py-1 px-2 text-muted-foreground">Montant</th>
                            </tr>
                          </thead>
                          <tbody>
                            {failDebitTable.map((r) => (
                              <tr key={r.reseau} className={r.isTotal ? "font-semibold bg-secondary/40" : ""}>
                                <td className="py-1 px-2">{r.reseau}</td>
                                <td className="text-right py-1 px-2">{r.comptes}</td>
                                <td className="text-right py-1 px-2 text-destructive">{r.montant}k€</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </CardContent>
                    </Card>
                  )}

                  {/* IBAN */}
                  {failIbanTable.length > 0 && (
                    <Card className="border border-border border-l-4" style={{ borderLeftColor: C.iban }}>
                      <CardHeader className="py-3 px-4">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: C.iban }} />
                          Comptes sans BIC IBAN valide
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        {failIbanHist.length > 0 && (
                          <ResponsiveContainer width="100%" height={180}>
                            <LineChart data={failIbanHist}>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 47% 15%)" />
                              <XAxis dataKey="month" fontSize={9} stroke="hsl(215 20% 65%)" angle={-30} textAnchor="end" height={40} />
                              <YAxis fontSize={10} stroke="hsl(215 20% 65%)" tickFormatter={(v) => `${v}k`} />
                              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}k€`, "Montant bloqué"]} />
                              <Line type="monotone" dataKey="montant" stroke={C.iban} strokeWidth={2} dot={{ r: 3 }} />
                            </LineChart>
                          </ResponsiveContainer>
                        )}
                        <table className="w-full text-xs mt-4 border-t border-border pt-2">
                          <thead>
                            <tr>
                              <th className="text-left py-1 px-2 text-muted-foreground">Réseau</th>
                              <th className="text-right py-1 px-2 text-muted-foreground">Comptes</th>
                              <th className="text-right py-1 px-2 text-muted-foreground">Montant</th>
                            </tr>
                          </thead>
                          <tbody>
                            {failIbanTable.map((r) => (
                              <tr key={r.reseau} className={r.isTotal ? "font-semibold bg-secondary/40" : ""}>
                                <td className="py-1 px-2">{r.reseau}</td>
                                <td className="text-right py-1 px-2">{r.comptes}</td>
                                <td className="text-right py-1 px-2" style={{ color: C.iban }}>{r.montant}k€</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  Aucune colonne de statut, solde ou IBAN détectée — section non disponible.
                </p>
              )}
            </section>
          )}

        </div>
      )}
    </div>
  );
}
