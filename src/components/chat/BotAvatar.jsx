import Image from "next/image";

// An AI-generated portrait, cropped close because it shows at 24 to 36px. The
// file is small (256px) on purpose: sharp can't resize images on the server.
export default function BotAvatar({ size = 24, online = false, className = "" }) {
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <div className="absolute inset-0 rounded-full overflow-hidden bg-skylight">
        <Image
          src="/images/olivia.jpg"
          alt=""
          fill
          sizes={`${size}px`}
          className="object-cover"
        />
      </div>
      {online && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 rounded-full bg-[#22c55e] border-2 border-slate"
          style={{ width: size * 0.3, height: size * 0.3 }}
        />
      )}
    </div>
  );
}
