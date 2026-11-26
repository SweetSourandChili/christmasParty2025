export default function Loading() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="space-y-4">
        <div className="flex items-baseline justify-center gap-1">
          <span className="font-display font-bold text-3xl text-[#ECE9E1]">
            kiki
          </span>
          <span className="font-serif-editorial italic text-3xl text-[#E52E2D]">
            ’27
          </span>
        </div>

        <div className="w-40 h-[2px] bg-[#ECE9E1]/15 overflow-hidden mx-auto relative">
          <div className="h-full w-1/2 bg-[#E52E2D] animate-[marqueeScroll_1.1s_ease-in-out_infinite]" />
        </div>

        <p className="font-mono-code text-[11px] uppercase tracking-[0.25em] text-[#9A968C]">
          sayfa yükleniyor
        </p>
      </div>
    </div>
  );
}
