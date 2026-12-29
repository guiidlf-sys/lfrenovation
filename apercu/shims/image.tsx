type P = { src: string; alt: string; fill?: boolean; priority?: boolean; sizes?: string; className?: string };
export default function Image({ src, alt, fill, priority, className = "" }: P) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className={`${fill ? "absolute inset-0 h-full w-full" : ""} ${className}`} />;
}
