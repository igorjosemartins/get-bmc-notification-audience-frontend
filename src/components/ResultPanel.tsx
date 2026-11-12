import { useState } from "react";
import type { Contact, Excluded } from "../api";
import { NOTIFICATION_TYPES } from "../constants";
import { useI18n } from "../i18n/I18nContext";
import type { SummaryData } from "../i18n/messages";
import { buildCsv, downloadCsv } from "../lib/csv";
import { ContactTable } from "./ContactTable";

interface Props {
  contacts: Contact[];
  excluded?: Excluded;
  fileName: string;
  summary: SummaryData;
  imageUrl: string;
  imageUrlInvalid: boolean;
}

// Aba da base; as demais abas são as chaves de `excluded`.
const BASE_TAB = "";

type ReasonTexts = Partial<Record<string, string>>;

export function ResultPanel({ contacts, excluded, fileName, summary, imageUrl, imageUrlInvalid }: Props) {
  const { t, formatNumber: fmt } = useI18n();
  const [tab, setTab] = useState(BASE_TAB);

  // Percorre as chaves sem depender do tipo: novos motivos aparecem sozinhos (com o nome da chave, se não houver tradução).
  const reasons = Object.entries(excluded ?? {});
  const reasonLabel = (reason: string) => (t.result.excludedReasons as ReasonTexts)[reason] ?? reason;
  const reasonHint = (reason: string) => (t.result.excludedHints as ReasonTexts)[reason];
  const current = reasons.find(([reason]) => reason === tab);

  // Montado na renderização para acompanhar a troca de idioma.
  // Ordem fixa: tipo · marca · evento · data · redirect · províncias (cada um só se houver); nos tipos por arquivo, arquivos e totais
  // no fim; no ganadores, linhas coladas e descartadas.
  const summaryText = [
    NOTIFICATION_TYPES.find(nt => nt.value === summary.type)?.label,
    summary.brand,
    summary.eventId !== undefined && t.result.summaryEvent(summary.eventId),
    summary.date,
    summary.redirectHash && t.result.summaryRedirect(summary.redirectHash),
    summary.provinces && (summary.provinces.length ? summary.provinces.join(", ") : t.result.summaryAllProvinces),
    summary.files && summary.files.names.join(", "),
    summary.files &&
      t.result.summaryFileRows(
        fmt(summary.files.rows),
        fmt(summary.files.users),
        fmt(contacts.length),
        summary.files.names.length > 1,
      ),
    summary.text && t.result.summaryTextLines(fmt(summary.text.lines), fmt(summary.text.discarded), summary.text.discarded !== 1),
  ]
    .filter(Boolean)
    .join(" · ");

  const downloadBlocked = !imageUrl ? t.result.downloadNeedsImage : imageUrlInvalid ? t.result.downloadBlocked : undefined;

  return (
    <section className="card result">
      <div className="result-header">
        <div>
          <h2>{contacts.length === 0 ? t.result.empty : t.result.count(fmt(contacts.length), contacts.length > 1)}</h2>
          <p className="muted">{summaryText}</p>
        </div>
        {contacts.length > 0 && (
          <button
            type="button"
            disabled={downloadBlocked !== undefined}
            title={downloadBlocked}
            onClick={() => downloadCsv(buildCsv(contacts, imageUrl, summary.type), fileName)}
          >
            {t.result.download}
          </button>
        )}
      </div>

      {reasons.length > 0 && (
        <div className="tabs" role="tablist" aria-label={t.result.tabsLabel}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === BASE_TAB}
            className={tab === BASE_TAB ? "tab selected" : "tab"}
            onClick={() => setTab(BASE_TAB)}
          >
            {t.result.baseTab} <span className="tab-count">{fmt(contacts.length)}</span>
          </button>
          {reasons.map(([reason, list]) => (
            <button
              key={reason}
              type="button"
              role="tab"
              aria-selected={tab === reason}
              className={tab === reason ? "tab selected" : "tab"}
              onClick={() => setTab(reason)}
            >
              {reasonLabel(reason)} <span className="tab-count">{fmt(list.length)}</span>
            </button>
          ))}
        </div>
      )}

      {current ? (
        <div role="tabpanel" className="tab-panel">
          {reasonHint(current[0]) && <p className="hint">{reasonHint(current[0])}</p>}
          {current[1].data.length === 0 ? (
            <p className="muted">{t.result.excludedEmpty}</p>
          ) : (
            // key: cada aba começa a prévia do início.
            <ContactTable key={current[0]} contacts={current[1].data} inCsv={false} />
          )}
        </div>
      ) : contacts.length > 0 ? (
        <div role={reasons.length > 0 ? "tabpanel" : undefined} className="tab-panel">
          {reasons.length > 0 && <p className="hint">{t.result.baseHint}</p>}
          <ContactTable key={BASE_TAB} contacts={contacts} inCsv />
        </div>
      ) : null}
    </section>
  );
}
