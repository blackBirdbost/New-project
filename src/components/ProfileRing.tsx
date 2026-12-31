export default function ProfileRing({ src, alt, size = 128 }: { src: string; alt: string; size?: number }) {
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center rounded-full border border-gray-200 bg-white p-1 shadow-sm"
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={alt}
        width={size - 8}
        height={size - 8}
        className="h-full w-full rounded-full bg-white object-cover"
        style={{ width: size - 10, height: size - 10 }}
      />
    </span>
  );
}
