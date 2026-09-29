import { useState } from "react";
import { PROVINCES } from "../constants";
import { useI18n } from "../i18n/I18nContext";

interface Props {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "").toUpperCase();

export function ProvincePicker({ value, onChange, disabled }: Props) {
  const { t } = useI18n();
  const [custom, setCustom] = useState("");
  const selected = new Set(value.map(normalize));
  const extras = value.filter(v => !PROVINCES.some(p => normalize(p) === normalize(v)));

  const toggle = (province: string) => {
    const key = normalize(province);
    onChange(selected.has(key) ? value.filter(v => normalize(v) !== key) : [...value, province]);
  };

  const addCustom = () => {
    const name = custom.trim();
    if (name && !selected.has(normalize(name))) onChange([...value, name]);
    setCustom("");
  };

  return (
    <fieldset className="field" disabled={disabled}>
      <legend>
        {t.provinces.legend} <span className="muted">{t.form.optional}</span>
      </legend>
      <p className="hint">
        {value.length === 0 ? t.provinces.none : t.provinces.selected(value.length)}{" "}
        {value.length > 0 && (
          <button type="button" className="link" onClick={() => onChange([])}>
            {t.provinces.clear}
          </button>
        )}
      </p>
      <div className="province-grid">
        {PROVINCES.map(p => (
          <label key={p} className="check">
            <input type="checkbox" checked={selected.has(normalize(p))} onChange={() => toggle(p)} />
            {p}
          </label>
        ))}
      </div>

      {extras.length > 0 && (
        <div className="chips">
          {extras.map(e => (
            <span key={e} className="chip">
              {e}
              <button type="button" aria-label={t.provinces.remove(e)} onClick={() => toggle(e)}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="inline">
        <input
          type="text"
          placeholder={t.provinces.otherPlaceholder}
          value={custom}
          onChange={e => setCustom(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
        />
        <button type="button" className="secondary" onClick={addCustom} disabled={!custom.trim()}>
          {t.provinces.add}
        </button>
      </div>
      <p className="hint">{t.provinces.matchHint}</p>
    </fieldset>
  );
}
