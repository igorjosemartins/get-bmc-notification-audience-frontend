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
  NOTIFICATION_TYPES,
  needsBrand,
  needsEvent,
  needsProvinces,
  needsRedirectLink,
  parseRedirectHash,
  REDIRECT_LINK_EXAMPLE,
  usesFile,
  usesText,
  type Brand,
  type NotificationType,
} from "../constants";
import { useI18n } from "../i18n/I18nContext";
import type { FileError, SummaryData } from "../i18n/messages";
import { csvFileName, readAudienceCsv, readUserIds } from "../lib/csv";
import { parseGanadores } from "../lib/ganadores";
import { ImagePreview } from "./ImagePreview";
import { ProvincePicker } from "./ProvincePicker";
import { ResultPanel } from "./ResultPanel";

interface Result {
  contacts: Contact[];
  excluded?: Excluded;
  fileName: string;
  summary: SummaryData;
}

// Arquivo lido em memória: o nome (para a lista e o resumo), a chave que identifica o arquivo,
// quantas linhas ele tinha e o que vai para a API, já limpo e sem repetidos (as linhas em si não ficam guardadas):
// no lanzamiento, os UserIds do relatório da Blip; no reenganche, os contatos da base da convocatoria.
interface UploadedFile {
  key: string;
  name: string;
  rows: number;
  /** Usuários válidos e sem repetidos do arquivo. */
  users: number;
  userIds: string[];
  contacts: Contact[];
}

// Arquivo recusado: aparece com o nome e o motivo, sem afetar os arquivos já aceitos.
interface RejectedFile {
  name: string;
  error: FileError;
}

// Mesmo nome, tamanho e data de modificação = o mesmo arquivo escolhido de novo.
const fileKey = (file: File) => `${file.name}:${file.size}:${file.lastModified}`;

// Quantas linhas descartadas da base colada aparecem na lista (o resto vira "e mais N").
const MAX_DISCARDED_SHOWN = 20;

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
  // reenganche: link do redirect enviado na convocatoria (só o hash vai para a API).
  const [redirectLinkInput, setRedirectLinkInput] = useState("");
  // Um relatório da Blip (ou uma base da convocatoria) pode vir em várias partes: todas são juntadas num único envio.
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFile[]>([]);
  const [fileReading, setFileReading] = useState(false);
  const fileReadId = useRef(0);
  // Base colada do ganadores: só em memória, formatada no próprio front.
  const [pastedText, setPastedText] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const audienceAbort = useRef<AbortController | null>(null);

  const eventId = parseEventId(eventIdInput);
  const showEvent = needsEvent(type);
  const showFile = usesFile(type);
  const showText = usesText(type);
  const showBrand = needsBrand(type);
  const showProvinces = needsProvinces(type);
  const showRedirectLink = needsRedirectLink(type);
  const redirectHash = parseRedirectHash(redirectLinkInput);
  const redirectLinkInvalid = redirectLinkInput.trim() !== "" && redirectHash === null;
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
  }, [type, eventIdInput, isoDate, brand, provinces, redirectLinkInput, files, pastedText]);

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

  // Descarta os arquivos anexados (e uma leitura em andamento).
  const clearFiles = () => {
    fileReadId.current++;
    setFiles([]);
    setRejectedFiles([]);
    setFileReading(false);
  };

  // Trocar de tipo descarta os arquivos e o texto colado: a base anexada não fica na memória.
  const changeType = (next: NotificationType) => {
    setType(next);
    clearFiles();
    setPastedText("");
  };

  const removeFile = (key: string) => {
    setFiles(current => current.filter(f => f.key !== key));
    setRejectedFiles([]);
  };

  // Os arquivos são lidos na hora da escolha, para avisar antes de chamar a API.
  // Escolher de novo ADICIONA à lista (as partes podem estar em pastas diferentes).
  const onFilesChange = async (selected: File[]) => {
    if (!selected.length) return;
    const readId = ++fileReadId.current;
    setRejectedFiles([]);
    setFileReading(true);

    // reenganche: CSV da convocatoria gerado aqui (contatos); lanzamiento: relatório da Blip (UserIds).
    const readsAudience = type === "reenganche";
    const read = await Promise.all(
      selected.map(async file => {
        try {
          if (readsAudience) {
            const csv = await readAudienceCsv(file);
            return { file, report: csv && { rows: csv.rows, userIds: [], contacts: csv.contacts } };
          }
          const report = await readUserIds(file);
          return { file, report: report && { rows: report.rows, userIds: report.userIds, contacts: [] } };
        } catch {
          return { file, report: undefined };
        }
      }),
    );
    if (readId !== fileReadId.current) return;

    const accepted: UploadedFile[] = [];
    const rejected: RejectedFile[] = [];
    const keys = new Set(files.map(f => f.key));

    for (const { file, report } of read) {
      const key = fileKey(file);
      const reject = (error: FileError) => rejected.push({ name: file.name, error });
      const users = report ? report.userIds.length + report.contacts.length : 0;

      if (report === undefined) reject("unreadable");
      else if (report === null) reject(readsAudience ? "noAudienceColumns" : "noUserId");
      else if (report.rows === 0) reject("empty");
      else if (users === 0) reject(readsAudience ? "noValidContacts" : "noValidUsers");
      else if (keys.has(key)) reject("duplicate");
      else {
        keys.add(key);
        accepted.push({ key, name: file.name, users, ...report });
      }
    }

    setFiles(current => [...current, ...accepted]);
    setRejectedFiles(rejected);
    setFileReading(false);
  };

  // Linhas lidas e usuários que vão para a API: válidos e sem repetidos, também entre os arquivos.
  const fileRows = files.reduce((sum, f) => sum + f.rows, 0);
  const fileUserIds = useMemo(() => [...new Set(files.flatMap(f => f.userIds))], [files]);
  // reenganche: contatos de todas as partes, sem telefones repetidos (fica a primeira ocorrência).
  const fileContacts = useMemo(() => {
    const unique = new Map<string, Contact>();
    for (const contact of files.flatMap(f => f.contacts)) {
      if (!unique.has(contact.phone)) unique.set(contact.phone, contact);
    }
    return [...unique.values()];
  }, [files]);
  const fileUsers = type === "reenganche" ? fileContacts.length : fileUserIds.length;

  const pasted = useMemo(() => (showText ? parseGanadores(pastedText) : null), [showText, pastedText]);

  const missing: string[] = [];
  if (showEvent && eventId === null) missing.push(t.form.missingFields.eventId);
  if (showEvent && !isoDate) missing.push(t.form.missingFields.date);
  if (showBrand && !brand) missing.push(t.form.missingFields.brand);
  if (showRedirectLink && redirectHash === null) missing.push(t.form.missingFields.redirectLink);
  if (showFile && !files.length) missing.push(t.form.missingFields.file);
  if (showText && !pasted?.contacts.length) missing.push(t.form.missingFields.text);
  if (!imageUrl || imageUrlInvalid) missing.push(t.form.missingFields.imageUrl);
  const canSubmit = missing.length === 0 && !loading && !fileReading;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    // Ganadores: a base já está pronta no front, sem chamada à API.
    if (showText) {
      if (!pasted) return;
      setError(null);
      setResult({
        contacts: pasted.contacts,
        // Sem data de evento nem marca: usa a data da geração.
        fileName: csvFileName({ type, date: new Date() }),
        summary: { type, text: { lines: pasted.lines, discarded: pasted.discarded.length } },
      });
      return;
    }

    let request: (signal: AbortSignal) => Promise<AudienceResponse>;
    let buildResult: (res: AudienceResponse) => Result;
    const selectedDate = dates?.find(d => d.isoDate === isoDate);
    const dateLabel = selectedDate && `${selectedDate.formattedDate} ${timeFormat.format(new Date(selectedDate.isoDate))}`;

    if (type === "reenganche") {
      if (eventId === null || !redirectHash || !files.length) return;
      // Base da convocatoria (todas as partes, sem telefones repetidos) + evento, data e hash do redirect.
      const contacts = fileContacts;
      const rows = fileRows;
      const fileNames = files.map(f => f.name);
      const hashId = redirectHash;
      request = signal =>
        postFileAudience({ notificationType: type, eventId, isoDate, hashId, contacts }, token, signal);
      buildResult = res => ({
        contacts: res.data,
        excluded: res.excluded,
        fileName: csvFileName({ type, date: new Date(isoDate) }),
        summary: {
          type,
          eventId,
          date: dateLabel,
          redirectHash: hashId,
          files: { names: fileNames, rows, users: contacts.length },
        },
      });
    } else if (showFile) {
      if (!files.length || !brand) return;
      // Todas as partes viram uma lista só, já sem inválidos e sem repetidos (a API valida de novo).
      const userIds = fileUserIds;
      const rows = fileRows;
      const fileNames = files.map(f => f.name);
      request = signal => postFileAudience({ notificationType: type, brand, userIds }, token, signal);
      buildResult = res => ({
        contacts: res.data,
        excluded: res.excluded,
        // Sem data de evento: usa a data da geração.
        fileName: csvFileName({ type, brand, date: new Date() }),
        summary: { type, brand, files: { names: fileNames, rows, users: userIds.length } },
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
      request = signal => fetchAudience(query, token, signal);
      buildResult = res => ({
        contacts: res.data,
        excluded: res.excluded,
        fileName: csvFileName({ type, brand: query.brand, date: new Date(isoDate) }),
        summary: {
          type,
          eventId,
          date: dateLabel,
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

        {showRedirectLink && (
          <div className="field">
            <label htmlFor="redirectLink">{t.form.redirectLink}</label>
            <input
              id="redirectLink"
              type="text"
              inputMode="url"
              placeholder={REDIRECT_LINK_EXAMPLE}
              value={redirectLinkInput}
              onChange={e => setRedirectLinkInput(e.target.value)}
              disabled={loading}
              autoComplete="off"
              aria-invalid={redirectLinkInvalid}
            />
            {redirectLinkInvalid ? (
              <p className="alert alert-error">{t.form.redirectLinkInvalid(REDIRECT_LINK_EXAMPLE)}</p>
            ) : (
              <p className="hint">{t.form.redirectLinkHint}</p>
            )}
          </div>
        )}

        {showFile && (
          <div className="field">
            <label htmlFor="reportFile">{type === "reenganche" ? t.form.audienceFile : t.form.file}</label>
            {/* Input nativo escondido: só o botão é clicável. Cada escolha adiciona arquivos à lista abaixo. */}
            <div className="file-picker">
              <input
                id="reportFile"
                type="file"
                multiple
                className="visually-hidden"
                accept=".csv,.txt,text/csv,text/plain"
                onChange={e => {
                  onFilesChange(Array.from(e.target.files ?? []));
                  // Limpa o valor para poder escolher o mesmo arquivo de novo.
                  e.target.value = "";
                }}
                disabled={loading || fileReading}
                aria-invalid={rejectedFiles.length > 0}
              />
              <label htmlFor="reportFile" className="file-button">
                {t.form.chooseFile}
              </label>
              {!files.length && <span className="file-name muted">{t.form.noFileChosen}</span>}
            </div>

            {files.length > 0 && (
              <ul className="file-list">
                {files.map(f => (
                  <li key={f.key}>
                    <span className="file-name">{f.name}</span>
                    <span className="muted">{t.form.fileCounts(fmt(f.rows), f.rows > 1, fmt(f.users), f.users > 1)}</span>
                    <button
                      type="button"
                      className="link"
                      onClick={() => removeFile(f.key)}
                      disabled={loading || fileReading}
                      aria-label={t.form.removeFileLabel(f.name)}
                    >
                      {t.form.removeFile}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {rejectedFiles.length > 0 && (
              <div className="alert alert-error" role="alert">
                {rejectedFiles.map((r, i) => (
                  <p key={`${r.name}-${i}`}>{t.form.fileRejected(r.name, t.form.fileErrors[r.error])}</p>
                ))}
              </div>
            )}

            {fileReading ? (
              <p className="hint">{t.form.fileReading}</p>
            ) : files.length > 0 ? (
              <p className="hint">
                {t.form.filesLoaded(fmt(fileRows), files.length, fmt(fileUsers), fileUsers > 1)}
              </p>
            ) : (
              <p className="hint">{type === "reenganche" ? t.form.audienceFileHint : t.form.fileHint}</p>
            )}
          </div>
        )}

        {showText && (
          <div className="field">
            <label htmlFor="ganadoresText">{t.form.ganadoresText}</label>
            <textarea
              id="ganadoresText"
              className="paste-area"
              placeholder={t.form.ganadoresPlaceholder}
              value={pastedText}
              onChange={e => setPastedText(e.target.value)}
              disabled={loading}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={pasted !== null && pasted.lines > 0 && pasted.contacts.length === 0}
            />
            {pasted && pasted.lines > 0 ? (
              <p className="hint">
                {t.form.ganadoresParsed(fmt(pasted.lines), pasted.lines > 1, fmt(pasted.contacts.length), pasted.contacts.length !== 1)}
              </p>
            ) : (
              <p className="hint">{t.form.ganadoresHint}</p>
            )}
            {pasted && pasted.discarded.length > 0 && (
              <div className="alert alert-warning" role="status">
                <p>{t.form.ganadoresDiscarded(fmt(pasted.discarded.length), pasted.discarded.length > 1)}</p>
                {pasted.discarded.slice(0, MAX_DISCARDED_SHOWN).map(d => (
                  <p key={d.line}>{t.form.ganadoresLine(d.line, t.form.ganadoresErrors[d.error])}</p>
                ))}
                {pasted.discarded.length > MAX_DISCARDED_SHOWN && (
                  <p>{t.form.ganadoresMoreLines(fmt(pasted.discarded.length - MAX_DISCARDED_SHOWN))}</p>
                )}
              </div>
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
