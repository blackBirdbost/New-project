export default function ProfileRing({ src, alt, size = 128 }: { src: string; alt: string; size?: number }) {
  return (
    <span
      className="profile-ring-spin relative inline-grid shrink-0 place-items-center rounded-full p-[4px]"
      style={{ width: size, height: size }}
    >
      <span className="grid h-full w-full place-items-center rounded-full bg-white p-[3px]">
        <img
          src={src}
          alt={alt}
          width={size - 14}
          height={size - 14}
          className="h-full w-full rounded-full border border-gray-200 bg-white object-cover"
          style={{ width: size - 14, height: size - 14 }}
        />
      </span>
    </span>
  );
}
