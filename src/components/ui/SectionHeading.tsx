interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: 'start' | 'center';
  invert?: boolean;
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'start',
  invert = false,
}: SectionHeadingProps) {
  const alignClass = align === 'center' ? 'text-center mx-auto' : 'text-start';

  return (
    <div className={`max-w-3xl ${alignClass}`}>
      {eyebrow ? (
        <p
          className={`text-sm font-semibold mb-3 ${
            invert ? 'text-[#5ED4D4]' : 'text-[#18A6A6]'
          }`}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={`font-display text-3xl md:text-4xl font-semibold tracking-tight leading-[1.18] ${
          invert ? 'text-white' : 'text-[#10253F]'
        }`}
      >
        {title}
      </h2>
      {subtitle ? (
        <p
          className={`mt-4 text-base md:text-lg leading-relaxed max-w-[68ch] ${
            align === 'center' ? 'mx-auto' : ''
          } ${invert ? 'text-slate-200' : 'text-[#4B5B70]'}`}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
