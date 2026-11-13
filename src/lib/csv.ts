import Papa from "papaparse";
import type { Contact } from "../api";
import { CSV_HEADERS, DISPLAY_TIME_ZONE, hasButtonVar, hasContactName, type NotificationType } from "../constants";

// Colunas por tipo: phone (com "+": é o único lugar onde o telefone ganha o "+"), urllink (o link de imagem,
// repetido em todas as linhas), buttonVar (só convocatoria: o telefone sem o "+") e 1 (nome; fora no lanzamiento,
// que não tem nome). A API devolve os telefones só com dígitos; a limpeza aqui é só garantia.
// O reenganche sai como a confirmacion: phone, urllink e 1.
export function buildCsv(contacts: Contact[], imageUrl: string, type: NotificationType) {
  const withButtonVar = hasButtonVar(type);
  const withName = hasContactName(type);
  const fields = [
    CSV_HEADERS.phone,
    CSV_HEADERS.imageUrl,
    ...(withButtonVar ? [CSV_HEADERS.buttonVar] : []),
    ...(withName ? [CSV_HEADERS.name] : []),
  ];
  const data = contacts.map(c => [
    `+${digitsOnly(c.phone)}`,
    imageUrl,
    ...(withButtonVar ? [digitsOnly(c.phone)] : []),
    ...(withName ? [c.name ?? ""] : []),
  ]);
  // UTF-8 sem BOM: a plataforma de disparo recusa o arquivo com BOM
  // ("Utilize somente caracteres no formato UTF-8"). Efeito colateral: o Excel mostra os acentos errado.
  return Papa.unparse({ fields, data }, { newline: "\r\n" });
}

// Telefone só com dígitos, o formato interno (a API e a leitura dos arquivos usam o mesmo).
export const digitsOnly = (phone: string) => phone.replace(/\D/g, "");

export function downloadCsv(contents: string, fileName: string) {
  const blob = new Blob([contents], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const slug = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Data AAAA-MM-DD no fuso de Buenos Aires.
export function isoDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: DISPLAY_TIME_ZONE }).format(date);
}

// audiencia_<tipo>_<marca>_<data>.csv (nos tipos por arquivo, a data é a da geração)
export function csvFileName(parts: { type: string; brand?: string; date: Date }) {
  return ["audiencia", parts.type, parts.brand && slug(parts.brand), isoDay(parts.date)].filter(Boolean).join("_") + ".csv";
}

// UserId de WhatsApp válido: "<número com código do país>@wa.gw.msging.net", com ou sem "+" no número
// (nunca assumir um dos dois). Mesma regra de getPhoneFromUserId na API (backend/src/helpers/blipHelper.ts),
// que continua validando.
const WHATSAPP_USER_ID = /^\+?\d{8,15}@wa\.gw\.msging\.net$/i;

export interface ReportUserIds {
  /** Linhas de dados do arquivo (o relatório tem uma linha por evento, então muitas são do mesmo usuário). */
  rows: number;
  /** UserIds válidos do arquivo, sem repetidos. */
  userIds: string[];
}

// Lê o relatório da Blip (separado por "|") e devolve só os UserIds de WhatsApp válidos, sem repetidos:
// um relatório de 130 mil linhas costuma virar alguns milhares de usuários, e só eles vão para a API.
// O arquivo fica só em memória. `null` = o cabeçalho não tem a coluna UserId.
export async function readUserIds(file: File): Promise<ReportUserIds | null> {
  const text = await file.text();
  const { data, meta } = Papa.parse<Record<string, string>>(text, {
    header: true,
    delimiter: "|",
    skipEmptyLines: true,
    transformHeader: h => h.replace(/^﻿/, "").trim(),
  });
  if (!meta.fields?.includes("UserId")) return null;

  const userIds = new Set<string>();
  for (const row of data) {
    // Sem o "+": "+5491...@..." e "5491...@..." são o mesmo usuário (a API limpa de novo).
    const userId = (row.UserId ?? "").trim().toLowerCase();
    if (WHATSAPP_USER_ID.test(userId)) userIds.add(userId.replace(/^\+/, ""));
  }
  return { rows: data.length, userIds: [...userIds] };
}

// Telefone da base: só os dígitos (o CSV traz "+549…"), de 8 a 15. Mesma regra de cleanPhone na API, que limpa de novo.
const toPhone = (value: string) => {
  const digits = digitsOnly(value);
  return digits.length >= 8 && digits.length <= 15 ? digits : undefined;
};

export interface AudienceCsv {
  /** Linhas de dados do arquivo. */
  rows: number;
  /** Contatos com telefone válido, sem repetidos (fica a primeira ocorrência). */
  contacts: Contact[];
}

// Lê de volta o CSV que esta aplicação gera (separado por vírgula), usando só as colunas phone e 1 (nome).
// Usado no reenganche, com a base da convocatoria. O arquivo fica só em memória.
// `null` = o cabeçalho não tem as colunas phone e 1.
export async function readAudienceCsv(file: File): Promise<AudienceCsv | null> {
  const text = await file.text();
  const { data, meta } = Papa.parse<Record<string, string>>(text, {
    header: true,
    delimiter: ",",
    skipEmptyLines: true,
    transformHeader: h => h.replace(/^\uFEFF/, "").trim(),
  });
  if (!meta.fields?.includes(CSV_HEADERS.phone) || !meta.fields.includes(CSV_HEADERS.name)) return null;

  const contacts = new Map<string, Contact>();
  for (const row of data) {
    const phone = toPhone(row[CSV_HEADERS.phone] ?? "");
    if (phone && !contacts.has(phone)) {
      contacts.set(phone, { name: (row[CSV_HEADERS.name] ?? "").trim(), phone });
    }
  }
  return { rows: data.length, contacts: [...contacts.values()] };
}
