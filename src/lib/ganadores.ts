import type { Contact } from "../api";

// Motivos para descartar uma linha da base colada (as demais seguem para o CSV).
export type GanadoresLineError = "columns" | "noPhone" | "duplicate";

export interface GanadoresParse {
  /** Linhas de dados (sem o cabeçalho e as linhas em branco). */
  lines: number;
  contacts: Contact[];
  /** `line` é o número da linha no texto colado (a partir de 1). */
  discarded: { line: number; error: GanadoresLineError }[];
}

// Cabeçalho opcional "Nombre | Apellido | Teléfono": reconhecido pela 1ª linha sem dígitos que cita nome e telefone.
const isHeader = (cols: string[]) => {
  const text = cols.join(" ").toLowerCase();
  return !/\d/.test(text) && text.includes("nombre") && /tel[eé]fono/.test(text);
};

// Mesmas regras de formatName/formatPhone da API (backend/src/helpers/stellantisHelper.ts), para as
// bases dos ganadores saírem iguais às das outras NAs.
const formatName = (name: string) =>
  name
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map(word => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");

// Só dígitos, sem 549/54/9 no começo (se o cliente já mandou), com 549 na frente (o "+" entra só no CSV).
const formatPhone = (digits: string) => `549${digits.replace(/^(549|54|9)/, "")}`;

// Lê a base enviada pelo cliente, uma pessoa por linha: "Nombre | Apellido | Teléfono".
// Linhas com colunas a mais ou a menos, sem telefone ou com telefone repetido são descartadas e listadas.
// O texto fica só em memória.
export function parseGanadores(text: string): GanadoresParse {
  const contacts: Contact[] = [];
  const discarded: GanadoresParse["discarded"] = [];
  const phones = new Set<string>();
  let lines = 0;
  let first = true;

  text.split(/\r?\n/).forEach((raw, index) => {
    if (!raw.trim()) return;
    const cols = raw.split("|").map(c => c.trim());
    if (first) {
      first = false;
      if (isHeader(cols)) return;
    }
    lines++;
    const line = index + 1;

    if (cols.length !== 3) return discarded.push({ line, error: "columns" });
    const [nombre, apellido, telefono] = cols;
    const digits = telefono.replace(/\D/g, "");
    if (!digits) return discarded.push({ line, error: "noPhone" });

    const phone = formatPhone(digits);
    if (phones.has(phone)) return discarded.push({ line, error: "duplicate" });
    phones.add(phone);

    // Nome e sobrenome iguais entram uma vez só, como na API.
    const name = formatName(nombre.toLowerCase() === apellido.toLowerCase() ? nombre : `${nombre} ${apellido}`);
    contacts.push({ name, phone });
  });

  return { lines, contacts, discarded };
}
