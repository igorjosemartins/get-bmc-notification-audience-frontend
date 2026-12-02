export type NotificationType = "confirmacion" | "beneficio" | "convocatoria" | "reenganche" | "lanzamiento" | "ganadores";

// Os rótulos são os nomes do negócio (e da API) e não mudam com o idioma.
export const NOTIFICATION_TYPES: { value: NotificationType; label: string }[] = [
  { value: "confirmacion", label: "Confirmación" },
  { value: "ganadores", label: "Ganadores" },
  { value: "beneficio", label: "Beneficio" },
  { value: "convocatoria", label: "Convocatoria" },
  { value: "reenganche", label: "Reenganche" },
  { value: "lanzamiento", label: "Lanzamiento" },
];

// Tipos cuja base vem de arquivos do usuário, enviados no body do POST /audience:
// lanzamiento (relatório da Blip, sem evento nem data) e reenganche (CSV da convocatoria gerado aqui).
export const usesFile = (type: NotificationType) => type === "lanzamiento" || type === "reenganche";
// Tipos cuja base o usuário cola como texto e o front formata sozinho, sem chamar a API
// (o ganadores não exclui opt-out e não depende de evento, data nem marca).
export const usesText = (type: NotificationType) => type === "ganadores";
export const needsEvent = (type: NotificationType) => type !== "lanzamiento" && !usesText(type);
// O reenganche não exclui opt-out (a convocatoria já excluiu), então não tem marca.
export const needsBrand = (type: NotificationType) =>
  type !== "confirmacion" && type !== "reenganche" && !usesText(type);
export const needsProvinces = (type: NotificationType) => type === "convocatoria";
// reenganche: link do redirect enviado na convocatoria; só o hash vai para a API.
export const needsRedirectLink = (type: NotificationType) => type === "reenganche";
// No lanzamiento a API devolve só o telefone, e o CSV sai sem a coluna de nome.
export const hasContactName = (type: NotificationType) => type !== "lanzamiento";
// A convocatoria leva no CSV a coluna buttonVar (telefone sem o "+"), usada pelo botão da mensagem.
export const hasButtonVar = (type: NotificationType) => type === "convocatoria";

export const BRANDS = ["Fiat", "Jeep", "Ram", "Peugeot", "Citroën", "DS Automobiles", "Leapmotor"] as const;
export type Brand = (typeof BRANDS)[number];


// A API compara o nome exato (sem acentos/maiúsculas/espaços) com o cadastro da Stellantis.
export const PROVINCES = [
  "Buenos Aires",
  "Ciudad Autónoma de Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
];

// Links do redirect: https://redirect-api.digitalbot.com.br/<hash>. O hash tem só letras, números, "-" e "_".
const REDIRECT_LINK = /^https:\/\/redirect-api\.digitalbot\.com\.br\/([A-Za-z0-9_-]{1,64})\/?$/i;
// Placeholder do campo e formato citado na mensagem de erro (com "..." para não parecer já preenchido).
export const REDIRECT_LINK_EXAMPLE = "https://redirect-api.digitalbot.com.br/...";

// Hash do link do redirect, ou null se o link não estiver no formato esperado.
export const parseRedirectHash = (value: string) => value.trim().match(REDIRECT_LINK)?.[1] ?? null;

export const DISPLAY_TIME_ZONE = "America/Argentina/Buenos_Aires";

// Cabeçalhos do CSV esperados pela ferramenta de disparo.
// Ordem: phone, urllink (link de imagem, obrigatório), buttonVar (só convocatoria),
// 1 (nome; fora nos tipos sem nome, como o lanzamiento).
// O reenganche lê de volta o CSV da convocatoria pelas colunas phone e 1.
export const CSV_HEADERS = { phone: "phone", imageUrl: "urllink", buttonVar: "buttonVar", name: "1" } as const;