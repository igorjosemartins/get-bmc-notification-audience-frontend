import Papa from "papaparse";
import type { Contact } from "../api";
import { CSV_HEADERS, DISPLAY_TIME_ZONE, hasButtonVar, hasContactName, type NotificationType } from "../constants";

// Colunas por tipo: phone, urllink (o link de imagem, repetido em todas as linhas),
// buttonVar (só convocatoria: o telefone sem o "+") e 1 (nome; fora no lanzamiento, que não tem nome).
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
    c.phone,
    imageUrl,
    ...(withButtonVar ? [c.phone.replace(/^\+/, "")] : []),
    ...(withName ? [c.name ?? ""] : []),
  ]);
  // UTF-8 sem BOM: a plataforma de disparo recusa o arquivo com BOM
  // ("Utilize somente caracteres no formato UTF-8"). Efeito colateral: o Excel mostra os acentos errado.
  return Papa.unparse({ fields, data }, { newline: "\r\n" });
}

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

// UserId de WhatsApp válido: "<número com código do país>@wa.gw.msging.net".
// Mesma regra de getPhoneFromUserId na API (backend/src/helpers/blipHelper.ts), que continua validando.
const WHATSAPP_USER_ID = /^\d{8,15}@wa\.gw\.msging\.net$/i;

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
    const userId = (row.UserId ?? "").trim().toLowerCase();
    if (WHATSAPP_USER_ID.test(userId)) userIds.add(userId);
  }
  return { rows: data.length, userIds: [...userIds] };
}
