import borhanLogoImg from '../assets/images/borhan_brand_logo_clean_1796203756894.jpg';

export function BrandLogo({
  size = 36,
  showWordmark = true,
  className = '',
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className="shrink-0 rounded-xl overflow-hidden shadow-sm ring-1 ring-slate-900/10 dark:ring-white/15 bg-gradient-to-br from-blue-600 to-teal-600"
        style={{ width: size, height: size }}
      >
        <img
          src={borhanLogoImg}
          alt="لوگوی برهان"
          width={size}
          height={size}
          className="w-full h-full object-cover block"
          decoding="async"
        />
      </div>
      {showWordmark && (
        <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
          برهان
        </span>
      )}
    </div>
  );
}
