interface BrandLogoProps {
  size?: 'sm' | 'lg';
}

export function BrandLogo({ size = 'sm' }: BrandLogoProps) {
  if (size === 'lg') {
    return (
      <div className="flex flex-col items-center gap-3">
        <img
          src="./brand/LogoProFinancas.svg"
          alt="ProFinanças"
          className="h-12 w-auto object-contain drop-shadow-md"
        />
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-300">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
          Galeria Digital
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <img
        src="./brand/LogoProFinancas.svg"
        alt="ProFinanças"
        className="h-7 w-auto object-contain"
      />
      <span className="rounded-md border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-indigo-300">
        Galeria
      </span>
    </div>
  );
}
