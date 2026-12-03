import type { CSSProperties } from "react";
import { VARIANTES } from "@/contenido/imagenes";

/* Imagen liviana: el navegador elige AVIF (o WebP) y el ancho justo para el lugar donde se muestra (`sizes`), en vez
   de bajar siempre el JPG grande. El JPG queda de respaldo. <picture> va con display: contents, así no cambia el
   layout: los estilos siguen apuntando al <img>. Las variantes las genera scripts/imagenes.mjs. */
type Props = {
  src: string; // "/img/nombre.jpg"
  alt: string;
  sizes: string;
  width?: number;
  height?: number;
  className?: string;
  style?: CSSProperties;
  prioridad?: boolean; // la imagen principal de la primera pantalla: sin lazy y con prioridad alta
};

export function Foto({
  src,
  alt,
  sizes,
  width,
  height,
  className,
  style,
  prioridad,
}: Props) {
  const nombre = src
    .split("/")
    .pop()!
    .replace(/\.[a-z]+$/i, "");
  const anchos = VARIANTES[nombre];
  const img = (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      style={style}
      sizes={anchos ? sizes : undefined}
      loading={prioridad ? "eager" : "lazy"}
      decoding={prioridad ? "sync" : "async"}
      fetchPriority={prioridad ? "high" : undefined}
    />
  );
  if (!anchos) return img;
  const set = (ext: string) =>
    anchos.map((a) => `/img/v/${nombre}-${a}.${ext} ${a}w`).join(", ");
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      {img}
    </picture>
  );
}
