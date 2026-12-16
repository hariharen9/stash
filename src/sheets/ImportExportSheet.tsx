import { useMemo, useRef, useState } from "react";
import { Copy, Download, FileUp, Upload } from "lucide-react";
import {
  buildExportFile,
  parseImportContent,
  type ExportFormat,
  type ExportScope,
  type ImportCandidate,
} from "../lib/importExport";
import type { StashItem } from "../lib/types";

interface ImportExportSheetProps {
  initialTab?: "import" | "export";
  items: StashItem[];
  onImportBatch: (
    batch: ImportCandidate[],
    opts: { skipDuplicates: boolean; enrichMissingMetadata: boolean },
  ) => Promise<{ imported: number; skipped: number }>;
  onToast: (msg: string) => void;
  onClose: () => void;
}

const CHUNK_SIZE = 50;

/** Tabbed neobrutalist Import (HTML/CSV/JSON/MD) & Export (JSON/HTML/CSV/MD) modal. */
export function ImportExportSheet({
  initialTab = "import",
  items,
  onImportBatch,
  onToast,
  onClose,
}: ImportExportSheetProps) {
  const [tab, setTab] = useState<"import" | "export">(initialTab);

  // Import state
  const [rawContent, setRawContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [extraTag, setExtraTag] = useState("");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [enrichMissing, setEnrichMissing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Export state
  const [exportFormat, setExportFormat] = useState<ExportFormat>("json");
  const [exportScope, setExportScope] = useState<ExportScope>("all");

  const parsed = useMemo(
    () => parseImportContent(rawContent, fileName),
    [rawContent, fileName],
  );

  const existingUrls = useMemo(
    () => new Set(items.map((i) => i.url).filter((u): u is string => Boolean(u))),
    [items],
  );

  const duplicateCount = useMemo(
    () =>
      parsed.items.filter((i) => i.url && existingUrls.has(i.url)).length,
    [parsed.items, existingUrls],
  );

  const exportPreview = useMemo(
    () => buildExportFile(items, exportFormat, exportScope),
    [items, exportFormat, exportScope],
  );

  const exportCount = useMemo(() => {
    return items.filter((item) => {
      if (exportScope === "active") return !item.trashedAt && !item.archived;
      if (exportScope === "all") return !item.trashedAt;
      return true;
    }).length;
  }, [items, exportScope]);

  const handleFile = async (file: File) => {
    const text = await file.text();
    setFileName(file.name);
    setRawContent(text);
  };

  const runImport = async () => {
    if (parsed.items.length === 0 || importing) return;
    setImporting(true);
    setProgress({ done: 0, total: parsed.items.length });

    const cleanExtra = extraTag.trim().toLowerCase().replace(/^#/, "");
    const prepared = cleanExtra
      ? parsed.items.map((entry) => ({
          ...entry,
          tags: [...new Set([...entry.tags, cleanExtra])],
        }))
      : parsed.items;

    let totalImported = 0;
    let totalSkipped = 0;

    try {
      for (let i = 0; i < prepared.length; i += CHUNK_SIZE) {
        const chunk = prepared.slice(i, i + CHUNK_SIZE);
        const res = await onImportBatch(chunk, {
          skipDuplicates,
          enrichMissingMetadata: enrichMissing,
        });
        totalImported += res.imported;
        totalSkipped += res.skipped;
        setProgress({
          done: Math.min(i + chunk.length, prepared.length),
          total: prepared.length,
        });
      }
      onToast(
        `Imported ${totalImported} item${totalImported === 1 ? "" : "s"}${
          totalSkipped > 0 ? ` (${totalSkipped} skipped)` : ""
        } ✓`,
      );
      onClose();
    } catch {
      onToast("Import failed partway — check your connection");
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadExport = () => {
    const blob = new Blob([exportPreview.content], {
      type: exportPreview.mimeType,
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportPreview.filename;
    a.click();
    URL.revokeObjectURL(url);
    onToast(`Downloaded ${exportPreview.filename} ✓`);
  };

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard.writeText(exportPreview.content);
      onToast("Export copied to clipboard ⧉");
    } catch {
      onToast("Copy blocked in this browser");
    }
  };

  return (
    <div className="set-wrap">
      <div className="set-head">
        <h2>Import & Export</h2>
        <span className="mut">
          Bring bookmarks from anywhere or back up your Stash
        </span>
      </div>

      <div className="set-seg" style={{ marginBottom: "14px" }}>
        <button
          type="button"
          className={`btn icon-btn set-seg-btn${tab === "import" ? " pri" : ""}`}
          onClick={() => setTab("import")}
        >
          <Upload size={14} strokeWidth={2.5} aria-hidden="true" />
          <span>Import</span>
        </button>
        <button
          type="button"
          className={`btn icon-btn set-seg-btn${tab === "export" ? " pri" : ""}`}
          onClick={() => setTab("export")}
        >
          <Download size={14} strokeWidth={2.5} aria-hidden="true" />
          <span>Export</span>
        </button>
      </div>

      {tab === "import" ? (
        <div style={{ display: "grid", gap: "12px" }}>
          <div
            className="set-card"
            style={{
              margin: 0,
              textAlign: "center",
              borderStyle: "dashed",
              cursor: "pointer",
            }}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(ev) => ev.preventDefault()}
            onDrop={(ev) => {
              ev.preventDefault();
              const file = ev.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
          >
            <FileUp
              size={24}
              strokeWidth={2.4}
              style={{ marginBottom: "6px" }}
              aria-hidden="true"
            />
            <div style={{ fontWeight: 700 }}>
              {fileName
                ? `Loaded: ${fileName}`
                : "Drop bookmarks file or click to browse"}
            </div>
            <div className="mut" style={{ fontSize: "12px", marginTop: "4px" }}>
              Chrome / Firefox / Safari HTML · Raindrop CSV · Pocket CSV/HTML ·
              Stash JSON · Markdown
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".html,.htm,.csv,.json,.md,.txt"
              hidden
              onChange={(ev) => {
                const file = ev.target.files?.[0];
                if (file) void handleFile(file);
                ev.target.value = "";
              }}
            />
          </div>

          <textarea
            className="cap-area"
            rows={4}
            placeholder="…or paste raw bookmarks HTML, CSV, JSON, or a list of URLs here"
            value={rawContent}
            onChange={(ev) => {
              setFileName("");
              setRawContent(ev.target.value);
            }}
          />

          {rawContent.trim().length > 0 && (
            <div className="set-card" style={{ margin: 0, display: "grid", gap: "8px" }}>
              <div className="row" style={{ flexWrap: "wrap", gap: "8px" }}>
                <span className="badge" style={{ background: "#74c0fc" }}>
                  {parsed.formatLabel}
                </span>
                <b>
                  {parsed.items.length} item{parsed.items.length === 1 ? "" : "s"}{" "}
                  detected
                </b>
                {duplicateCount > 0 && (
                  <span className="mut">
                    ({duplicateCount} already in Stash)
                  </span>
                )}
              </div>

              <label className="row" style={{ gap: "8px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(ev) => setSkipDuplicates(ev.target.checked)}
                />
                <span>Skip URLs already saved in Stash</span>
              </label>

              <label className="row" style={{ gap: "8px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={enrichMissing}
                  onChange={(ev) => setEnrichMissing(ev.target.checked)}
                />
                <span>Fetch missing titles & thumbnails in background</span>
              </label>

              <input
                className="fld"
                style={{ margin: 0 }}
                placeholder="Optional #tag to add to all imported items (e.g. imported)"
                value={extraTag}
                onChange={(ev) => setExtraTag(ev.target.value)}
              />

              {progress && (
                <div>
                  <div className="mut" style={{ marginBottom: "4px" }}>
                    Importing {progress.done} / {progress.total}…
                  </div>
                  <div className="splash-bar" style={{ height: "10px" }}>
                    <div
                      className="splash-bar-fill"
                      style={{
                        width: `${Math.round((progress.done / progress.total) * 100)}%`,
                        animation: "none",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="set-foot">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <span className="sp" />
            <button
              type="button"
              className="btn pri icon-btn"
              disabled={parsed.items.length === 0 || importing}
              onClick={() => void runImport()}
            >
              <Upload size={15} strokeWidth={2.5} aria-hidden="true" />
              <span>
                {importing
                  ? "Importing…"
                  : `Import ${parsed.items.length || ""} item${parsed.items.length === 1 ? "" : "s"}`}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          <section className="set-card" style={{ margin: 0 }}>
            <div className="set-row">
              <div>
                <div className="set-lbl">Format</div>
                <div className="set-sub">
                  HTML imports into any browser; Markdown works in Obsidian/Notion
                </div>
              </div>
              <div className="set-seg" style={{ flexWrap: "wrap" }}>
                {(
                  [
                    ["json", "JSON"],
                    ["html", "Bookmarks HTML"],
                    ["csv", "CSV"],
                    ["markdown", "Markdown"],
                  ] as const
                ).map(([fmt, label]) => (
                  <button
                    key={fmt}
                    type="button"
                    className={`btn set-seg-btn${exportFormat === fmt ? " pri" : ""}`}
                    onClick={() => setExportFormat(fmt)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="set-row">
              <div>
                <div className="set-lbl">Include</div>
                <div className="set-sub">
                  {exportCount} item{exportCount === 1 ? "" : "s"} selected
                </div>
              </div>
              <div className="set-seg">
                {(
                  [
                    ["active", "Active"],
                    ["all", "With Archive"],
                    ["withTrash", "With Trash"],
                  ] as const
                ).map(([sc, label]) => (
                  <button
                    key={sc}
                    type="button"
                    className={`btn set-seg-btn${exportScope === sc ? " pri" : ""}`}
                    onClick={() => setExportScope(sc)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <div className="set-foot">
            <button
              type="button"
              className="btn icon-btn"
              onClick={() => void handleCopyExport()}
            >
              <Copy size={15} strokeWidth={2.5} aria-hidden="true" />
              <span>Copy</span>
            </button>
            <span className="sp" />
            <button
              type="button"
              className="btn pri icon-btn"
              onClick={handleDownloadExport}
            >
              <Download size={15} strokeWidth={2.5} aria-hidden="true" />
              <span>Download {exportPreview.filename}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
