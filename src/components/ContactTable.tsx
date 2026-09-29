import { useState } from "react";
import type { Contact } from "../api";
import { useI18n } from "../i18n/I18nContext";

interface Props {
  contacts: Contact[];
  /** A lista vai no CSV (só a base); muda o aviso do limite da prévia. */
  inCsv: boolean;
}

// Prévia: começa com 10 linhas e cresce de 50 em 50 até 500.
const INITIAL_ROWS = 10;
const STEP_ROWS = 50;
const MAX_ROWS = 500;

// A coluna de nome sai dos dados: o lanzamiento só tem telefone.
export function ContactTable({ contacts, inCsv }: Props) {
  const { t, formatNumber: fmt } = useI18n();
  const [visible, setVisible] = useState(INITIAL_ROWS);

  const limit = Math.min(contacts.length, MAX_ROWS);
  const shown = Math.min(visible, limit);
  const nextStep = Math.min(STEP_ROWS, limit - shown);
  const rows = contacts.slice(0, shown);

  const hasName = contacts.some(c => c.name !== undefined);

  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th className="num">#</th>
              <th>{t.result.phone}</th>
              {hasName && <th>{t.result.name}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((c, i) => (
              <tr key={c.phone}>
                <td className="num muted">{i + 1}</td>
                <td className="mono">{c.phone}</td>
                {hasName && <td>{c.name}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="actions">
        <span className="hint">
          {t.result.showing(fmt(shown), fmt(contacts.length))}
          {shown >= limit && contacts.length > MAX_ROWS && ` ${(inCsv ? t.result.previewCap : t.result.previewCapNoCsv)(fmt(MAX_ROWS))}`}
        </span>
        {nextStep > 0 && (
          <button type="button" className="secondary small" onClick={() => setVisible(shown + nextStep)}>
            {t.result.showMore(fmt(nextStep))}
          </button>
        )}
        {shown > INITIAL_ROWS && (
          <button type="button" className="secondary small" onClick={() => setVisible(INITIAL_ROWS)}>
            {t.result.showLess}
          </button>
        )}
      </div>
    </>
  );
}
