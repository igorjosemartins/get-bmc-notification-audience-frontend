export type NotificationType = "confirmacion" | "beneficio" | "convocatoria" | "lanzamiento";

// Os rótulos são os nomes do negócio (e da API) e não mudam com o idioma.
export const NOTIFICATION_TYPES: { value: NotificationType; label: string }[] = [
  { value: "confirmacion", label: "Confirmación" },
  { value: "beneficio", label: "Beneficio" },
  { value: "convocatoria", label: "Convocatoria" },
  { value: "lanzamiento", label: "Lanzamiento" },
];

// Tipos cuja base vem de um arquivo do usuário (POST /audience), sem evento nem data.
export const usesFile = (type: NotificationType) => type === "lanzamiento";
export const needsEvent = (type: NotificationType) => !usesFile(type);
export const needsBrand = (type: NotificationType) => type !== "confirmacion";
export const needsProvinces = (type: NotificationType) => type === "convocatoria";
// Nos tipos por arquivo a API devolve só o telefone, e o CSV sai sem a coluna de nome.
export const hasContactName = (type: NotificationType) => !usesFile(type);
// A convocatoria leva no CSV a coluna buttonVar (telefone sem o "+"), usada pelo botão da mensagem.
export const hasButtonVar = (type: NotificationType) => type === "convocatoria";

// Limite de UserIds aceito pelo POST /audience.
export const MAX_FILE_USER_IDS = 200_000;

export const BRANDS = ["Fiat", "Jeep", "Ram", "Peugeot", "Citroën"] as const;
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

export const DISPLAY_TIME_ZONE = "America/Argentina/Buenos_Aires";

// Cabeçalhos do CSV esperados pela ferramenta de disparo.
// Ordem: phone, urllink (link de imagem, obrigatório), buttonVar (só convocatoria),
// 1 (nome; fora nos tipos sem nome, como o lanzamiento).
export const CSV_HEADERS = { phone: "phone", imageUrl: "urllink", buttonVar: "buttonVar", name: "1" } as const;