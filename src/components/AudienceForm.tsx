import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ApiError,
  fetchAudience,
  fetchAvailableDates,
  postFileAudience,
  type AudienceQuery,
  type AudienceResponse,
  type AvailableDate,
  type Contact,
  type Excluded,
} from "../api";
import { useAuth } from "../auth/AuthContext";
import {
  BRANDS,
  DISPLAY_TIME_ZONE,
  MAX_FILE_USER_IDS,
  NOTIFICATION_TYPES,
  needsBrand,
  needsEvent,
  needsProvinces,
  usesFile,
  type Brand,
  type NotificationType,
} from "../constants";
import { useI18n } from "../i18n/I18nContext";
import type { FileError, SummaryData } from "../i18n/messages";
import { csvFileName, readUserIds } from "../lib/csv";
import { ImagePreview } from "./ImagePreview";
import { ProvincePicker } from "./ProvincePicker";
import { ResultPanel } from "./ResultPanel";

interface Result {
  contacts: Contact[];
  excluded?: Excluded;
  fileName: string;
  summary: SummaryData;
}

// Relatório lido em memória: só o nome (para o resumo) e os UserIds brutos.
interface UploadedFile {
  name: string;
  userIds: string[];
}

const parseEventId = (value: string) => (/^\d+$/.test(value) && Number(value) > 0 ? Number(value) : null);

const isHttpUrl = (value: string) => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

export function AudienceForm() {
  const { token, handleUnauthorized, logout } = useAuth();
  const { t, intlLocale, formatNumber: fmt } = useI18n();
  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat(intlLocale, { timeZone: DISPLAY_TIME_ZONE, hour: "2-digit", minute: "2-digit" }),
    [intlLocale],
  );

  const [type, setType] = useState<NotificationType>("confirmacion");
  const [eventIdInput, setEventIdInput] = useState("");
  const [dates, setDates] = useState<AvailableDate[] | null>(null);
  const [datesLoading, setDatesLoading] = useState(false);
  const [datesError, setDatesError] = useState<ApiError | null>(null);
  const [isoDate, setIsoDate] = useState("");
  const [brand, setBrand] = useState<Brand | "">("");
  const [provinces, setProvinces] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [file, setFile] = useState<UploadedFile | null>(null);
  // Nome do último arquivo escolhido, exibido mesmo quando ele é recusado.
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<FileError | null>(null);
  const [fileReading, setFileReading] = useState(false);
  const fileReadId = useRef(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const audienceAbort = useRef<AbortController | null>(null);

  const eventId = parseEventId(eventIdInput);
  const showEvent = needsEvent(type);
  const showFile = usesFile(type);
  const showBrand = needsBrand(type);
  const showProvinces = needsProvinces(type);
  const imageUrl = imageUrlInput.trim();
  const imageUrlInvalid = imageUrl !== "" && !isHttpUrl(imageUrl);

  // Retorna o erro a exibir, ou null se já foi tratado (login/cancelamento).
  // Guarda o ApiError (e não o texto) para a mensagem acompanhar a troca de idioma.
  const handleError = (err: unknown): ApiError | null => {
    if (err instanceof DOMException && err.name === "AbortError") return null;
    if (err instanceof ApiError) {
      if (err.kind === "unauthorized") {
        handleUnauthorized();
        return null;
      }
      if (err.kind === "forbidden") {
        logout("forbidden");
        return null;
      }
      return err;
    }
    return new ApiError("server");
  };

  const errorText = (err: ApiError) =>
    err.kind === "invalid" && err.detail ? t.invalidDetail(err.detail) : t.apiErrors[err.kind];

  // Qualquer mudança nos parâmetros invalida a base gerada (o link de imagem não: ele só entra no CSV).
  useEffect(() => {
    setResult(null);
    setError(null);
  }, [type, eventIdInput, isoDate, brand, provinces, file]);

  // Busca as datas do evento (com debounce). A data é obrigatória em todos os tipos.
  useEffect(() => {
    setDates(null);
    setIsoDate("");
    setDatesError(null);
    if (eventId === null) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setDatesLoading(true);
      fetchAvailableDates(eventId, token, controller.signal)
        .then(res => {
          setDates(res.data);
          if (res.data.length === 1) setIsoDate(res.data[0].isoDate);
        })
        .catch(err => setDatesError(handleError(err)))
        .finally(() => {
          if (!controller.signal.aborted) setDatesLoading(false);
        });
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setDatesLoading(false);
    };
    // token fica de fora de propósito: renovar o login não deve refazer a busca.
  }, [eventId]);

  useEffect(() => () => audienceAbort.current?.abort(), []);

  // Descarta o arquivo anexado (e uma leitura em andamento).
  const clearFile = () => {
    fileReadId.current++;
    setFile(null);
    setFileName(null);
    setFileError(null);
    setFileReading(false);
  };

  // Trocar de tipo descarta o arquivo: a base anexada não fica na memória.
  const changeType = (next: NotificationType) => {
    setType(next);
    clearFile();
  };

  // O arquivo é lido na hora da escolha, para avisar antes de chamar a API.
  const onFileChange = async (selected: File | undefined) => {
    clearFile();
    if (!selected) return;
    const readId = fileReadId.current;
    setFileName(selected.name);

    setFileReading(true);
    try {
      const userIds = await readUserIds(selected);
      if (readId !== fileReadId.current) return;
      if (userIds === null) setFileError("noUserId");
      else if (userIds.length === 0) setFileError("empty");
      else if (userIds.length > MAX_FILE_USER_IDS) setFileError("tooMany");
      else setFile({ name: selected.name, userIds });
    } catch {
      if (readId === fileReadId.current) setFileError("unreadable");
    } finally {
      if (readId === fileReadId.current) setFileReading(false);
    }
  };

  const missing: string[] = [];
  if (showEvent && eventId === null) missing.push(t.form.missingFields.eventId);
  if (showEvent && !isoDate) missing.push(t.form.missingFields.date);
  if (showBrand && !brand) missing.push(t.form.missingFields.brand);
  if (showFile && !file) missing.push(t.form.missingFields.file);
  if (!imageUrl || imageUrlInvalid) missing.push(t.form.missingFields.imageUrl);
  const canSubmit = missing.length === 0 && !loading && !fileReading;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    let request: (signal: AbortSignal) => Promise<AudienceResponse>;
    let buildResult: (res: AudienceResponse) => Result;

    if (showFile) {
      if (!file || !brand) return;
      request = signal => postFileAudience({ notificationType: type, brand, userIds: file.userIds }, token, signal);
      buildResult = res => ({
        contacts: res.data,
        excluded: res.excluded,
        // Sem data de evento: usa a data da geração.
        fileName: csvFileName({ type, brand, date: new Date() }),
        summary: { type, brand, file: { name: file.name, rows: file.userIds.length } },
      });
    } else {
      if (eventId === null) return;
      const query: AudienceQuery = {
        notificationType: type,
        eventId,
        isoDate,
        brand: showBrand && brand ? brand : undefined,
        provinces: showProvinces && provinces.length ? provinces : undefined,
      };
      const selectedDate = dates?.find(d => d.isoDate === isoDate);
      request = signal => fetchAudience(query, token, signal);
      buildResult = res => ({
        contacts: res.data,
        excluded: res.excluded,
        fileName: csvFileName({ type, brand: query.brand, date: new Date(isoDate) }),
        summary: {
          type,
          eventId,
          date: selectedDate && `${selectedDate.formattedDate} ${timeFormat.format(new Date(selectedDate.isoDate))}`,
          brand: query.brand,
          provinces: showProvinces ? provinces : undefined,
        },
      });
    }

    audienceAbort.current?.abort();
    const controller = new AbortController();
    audienceAbort.current = controller;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      setResult(buildResult(await request(controller.signal)));
    } catch (err) {
      setError(handleError(err));
    } finally {
      if (audienceAbort.current === controller) {
        setLoading(false);
        audienceAbort.current = null;
      }
    }
  };

  return (
    <>
      <form className="card form" onSubmit={onSubmit}>
        <fieldset className="field" disabled={loading}>
          <legend>{t.form.typeLegend}</legend>
          <div className="type-options">
            {NOTIFICATION_TYPES.map(nt => (
              <label key={nt.value} className={`type-option ${type === nt.value ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="notificationType"
                  value={nt.value}
                  checked={type === nt.value}
                  onChange={() => changeType(nt.value)}
                />
                <strong>{nt.label}</strong>
                <span className="muted">{t.form.typeDescriptions[nt.value]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {showEvent && (
          <>
            <div className="field">
              <label htmlFor="eventId">{t.form.eventId}</label>
              <input
                id="eventId"
                type="text"
                inputMode="numeric"
                placeholder={t.form.eventIdPlaceholder}
                value={eventIdInput}
                onChange={e => setEventIdInput(e.target.value.replace(/\D/g, ""))}
                disabled={loading}
                autoComplete="off"
              />
            </div>
  
            <div className="field">
              <label htmlFor="isoDate">{t.form.date}</label>
              {eventId === null ? (
                <p className="hint">{t.form.enterEventId}</p>
              ) : datesLoading ? (
                <p className="hint">{t.form.loadingDates}</p>
              ) : datesError ? (
                <p className="alert alert-error">{errorText(datesError)}</p>
              ) : dates && dates.length === 0 ? (
                <p className="alert alert-warning">{t.form.noDates}</p>
              ) : dates ? (
                <select id="isoDate" value={isoDate} onChange={e => setIsoDate(e.target.value)} disabled={loading}>
                  <option value="">{t.form.select}</option>
                  {dates.map(d => (
                    <option key={d.isoDate} value={d.isoDate}>
                      {d.formattedDate} · {timeFormat.format(new Date(d.isoDate))} {t.form.timeZone}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          </>
        )}

        {showBrand && (
          <div className="field">
            <label htmlFor="brand">{t.form.brand}</label>
            <select id="brand" value={brand} onChange={e => setBrand(e.target.value as Brand | "")} disabled={loading}>
              <option value="">{t.form.select}</option>
              {BRANDS.map(b => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        )}

        {showProvinces && <ProvincePicker value={provinces} onChange={setProvinces} disabled={loading} />}

        {showFile && (
          <div className="field">
            <label htmlFor="reportFile">{t.form.file}</label>
            {/* Input nativo escondido: só o botão é clicável, e o nome do arquivo fica ao lado. */}
            <div className="file-picker">
              <input
                id="reportFile"
                type="file"
                className="visually-hidden"
                accept=".csv,.txt,text/csv,text/plain"
                onChange={e => {
                  onFileChange(e.target.files?.[0]);
                  // Limpa o valor para poder escolher o mesmo arquivo de novo.
                  e.target.value = "";
                }}
                disabled={loading}
                aria-invalid={fileError !== null}
              />
              <label htmlFor="reportFile" className="file-button">
                {t.form.chooseFile}
              </label>
              <span className={fileName ? "file-name" : "file-name muted"}>{fileName ?? t.form.noFileChosen}</span>
            </div>
            {fileReading ? (
              <p className="hint">{t.form.fileReading}</p>
            ) : fileError ? (
              <p className="alert alert-error">{t.form.fileErrors[fileError]}</p>
            ) : file ? (
              <p className="hint">{t.form.fileLoaded(fmt(file.userIds.length), file.userIds.length > 1)}</p>
            ) : (
              <p className="hint">{t.form.fileHint}</p>
            )}
          </div>
        )}

        <div className="field">
          <label htmlFor="imageUrl">{t.form.imageUrl}</label>
          <input
            id="imageUrl"
            type="text"
            inputMode="url"
            placeholder="https://…"
            value={imageUrlInput}
            onChange={e => setImageUrlInput(e.target.value)}
            disabled={loading}
            autoComplete="off"
            aria-invalid={imageUrlInvalid}
          />
          {imageUrlInvalid ? (
            <p className="alert alert-error">{t.form.imageUrlInvalid}</p>
          ) : (
            <p className="hint">{t.form.imageUrlHint}</p>
          )}
          {imageUrl && !imageUrlInvalid && <ImagePreview url={imageUrl} />}
        </div>

        <div className="actions">
          <button type="submit" disabled={!canSubmit}>
            {loading ? (
              <>
                <span className="spinner" aria-hidden /> {t.form.generating}
              </>
            ) : (
              t.form.generate
            )}
          </button>
          {!loading && missing.length > 0 && <span className="hint">{t.form.missing(missing.join(", "))}</span>}
          {loading && type === "convocatoria" && (
            <span className="hint">{t.form.convocatoriaSlow}</span>
          )}
          {loading && type === "lanzamiento" && (
            <span className="hint">{t.form.lanzamientoSlow}</span>
          )}
        </div>

        {error && (
          <p className="alert alert-error" role="alert">
            {errorText(error)}
          </p>
        )}
      </form>

      {result && <ResultPanel {...result} imageUrl={imageUrl} imageUrlInvalid={imageUrlInvalid} />}
    </>
  );
}
