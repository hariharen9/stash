import { Copy, ExternalLink } from "lucide-react";
import { colorForString, getHostname } from "../lib/url";
import { ITEM_STATUS_LIST, type ItemStatus, type StashItem } from "../lib/types";
import type { CardAction } from "./ItemCard";

interface ComparisonTableProps {
  items: StashItem[];
  onOpenDetail: (item: StashItem) => void;
  onSetStatus: (item: StashItem, status: ItemStatus | undefined) => void;
  onQuickNote: (item: StashItem, text: string) => void;
  onAction: (action: CardAction, item: StashItem) => void;
}

/** Responsive side-by-side comparison table for evaluating listings, links, and notes. */
export function ComparisonTable({
  items,
  onOpenDetail,
  onSetStatus,
  onQuickNote,
  onAction,
}: ComparisonTableProps) {
  return (
    <div
      style={{
        overflowX: "auto",
        WebkitOverflowScrolling: "touch",
        border: "3px solid var(--ink)",
        borderRadius: "14px",
        boxShadow: "var(--sh)",
        background: "var(--card)",
      }}
    >
      <table
        style={{
          width: "100%",
          minWidth: "660px",
          borderCollapse: "collapse",
          fontSize: "13px",
        }}
      >
        <thead>
          <tr
            style={{
              background: "var(--bg)",
              borderBottom: "3px solid var(--ink)",
              textAlign: "left",
            }}
          >
            <th style={{ padding: "10px 12px" }}>Item / Site</th>
            <th style={{ padding: "10px 12px" }}>Note (price, specs, pros/cons)</th>
            <th style={{ padding: "10px 12px" }}>Status</th>
            <th style={{ padding: "10px 12px" }}>Tags</th>
            <th style={{ padding: "10px 12px" }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const site =
              item.siteName || (item.url ? getHostname(item.url) : item.type);
            const title = (
              item.title ||
              item.text ||
              site ||
              "Saved item"
            ).slice(0, 80);
            const statusMeta = ITEM_STATUS_LIST.find(
              (s) => s.value === item.status,
            );

            return (
              <tr
                key={item.id}
                style={{
                  borderBottom: "2px solid color-mix(in srgb, var(--ink) 18%, transparent)",
                }}
              >
                <td style={{ padding: "10px 12px", maxWidth: "240px" }}>
                  <button
                    type="button"
                    style={{
                      background: "none",
                      border: 0,
                      padding: 0,
                      textAlign: "left",
                      cursor: "pointer",
                      fontWeight: 700,
                      color: "inherit",
                      display: "block",
                    }}
                    onClick={() => onOpenDetail(item)}
                  >
                    {title}
                  </button>
                  <div className="mut" style={{ fontSize: "11px", marginTop: "2px" }}>
                    {site}
                  </div>
                </td>

                <td style={{ padding: "10px 12px", minWidth: "200px" }}>
                  <input
                    className="fld"
                    style={{
                      margin: 0,
                      padding: "5px 8px",
                      fontSize: "12px",
                      width: "100%",
                    }}
                    defaultValue={item.text}
                    placeholder="Add note…"
                    onBlur={(ev) => {
                      const next = ev.target.value.trim();
                      if (next !== item.text) onQuickNote(item, next);
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter") {
                        ev.currentTarget.blur();
                      }
                    }}
                  />
                </td>

                <td style={{ padding: "10px 12px" }}>
                  <select
                    className="fld"
                    aria-label="Item status"
                    style={{
                      margin: 0,
                      padding: "5px 8px",
                      fontSize: "12px",
                      background: statusMeta ? statusMeta.color : "var(--card)",
                      color: statusMeta ? "#161616" : "var(--ink)",
                      fontWeight: 700,
                    }}
                    value={item.status ?? ""}
                    onChange={(ev) => {
                      const val = ev.target.value as ItemStatus | "";
                      onSetStatus(item, val || undefined);
                    }}
                  >
                    <option value="">No status</option>
                    {ITEM_STATUS_LIST.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </td>

                <td style={{ padding: "10px 12px" }}>
                  <div className="row" style={{ flexWrap: "wrap", gap: "4px" }}>
                    {item.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="tag"
                        style={{
                          fontSize: "10px",
                          background: `color-mix(in srgb, ${colorForString(t)} 42%, var(--card))`,
                        }}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </td>

                <td style={{ padding: "10px 12px" }}>
                  <div className="row" style={{ gap: "6px" }}>
                    <button
                      type="button"
                      className="btn"
                      aria-label="Copy"
                      onClick={() => onAction("copy", item)}
                    >
                      <Copy size={13} strokeWidth={2.5} aria-hidden="true" />
                    </button>
                    {item.type === "link" && (
                      <button
                        type="button"
                        className="btn pri"
                        aria-label="Open"
                        onClick={() => onAction("open", item)}
                      >
                        <ExternalLink size={13} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
