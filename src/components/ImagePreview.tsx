import { useEffect, useState } from "react";
import { useI18n } from "../i18n/I18nContext";

interface Props {
  url: string;
}

type Status = "loading" | "loaded" | "error";

// Espera o usuário parar de digitar antes de tentar carregar a imagem.
const DEBOUNCE_MS = 400;

export function ImagePreview({ url }: Props) {
  const { t } = useI18n();
  const [src, setSrc] = useState("");
  const [status, setStatus] = useState<Status>("loading");
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSrc(url);
      setStatus("loading");
      setSize(null);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [url]);

  const pending = src !== url;

  return (
    <div className="image-preview">
      {src && (
        <img
          key={src}
          src={src}
          alt={t.image.alt}
          referrerPolicy="no-referrer"
          className={status === "loaded" && !pending ? "" : "hidden"}
          onLoad={e => {
            setSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight });
            setStatus("loaded");
          }}
          onError={() => setStatus("error")}
        />
      )}

      {(pending || status === "loading") && <p className="hint">{t.image.loading}</p>}
      {!pending && status === "loaded" && size && (
        <p className="hint">{t.image.loaded(size.width, size.height)}</p>
      )}
      {!pending && status === "error" && (
        <p className="alert alert-warning" role="alert">
          {t.image.error}
        </p>
      )}
    </div>
  );
}
