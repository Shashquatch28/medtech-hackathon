import { useState } from "react";

export function FundusViewer({ image, heatmap }: { image: string; heatmap?: string }) {
  const [opacity, setOpacity] = useState(0.55);
  return (
    <figure className="overflow-hidden rounded-lg bg-well text-white">
      <div className="flex justify-center p-3">
        <div className="relative">
          <img src={image} alt="Retina photo" className="max-h-[70vh] max-w-full" />
          {heatmap && (
            <img
              src={`data:image/png;base64,${heatmap}`}
              alt="Areas the model paid most attention to"
              className="absolute inset-0 h-full w-full"
              style={{ opacity }}
            />
          )}
        </div>
      </div>
      {heatmap && (
        <figcaption className="no-print border-t border-white/20 px-4 py-3">
          <label className="flex items-center gap-3">
            <span className="whitespace-nowrap">Attention overlay</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="grow accent-defer"
            />
            <span className="w-12 text-right tabular-nums">{Math.round(opacity * 100)}%</span>
          </label>
          <p className="mt-1 text-sm text-white/75">
            Red marks where the model looked most. It does not identify lesions.
          </p>
        </figcaption>
      )}
    </figure>
  );
}
