'use dom';

import type { DOMProps } from 'expo/dom';
import { useEffect, useEffectEvent, useRef } from 'react';

import type { mountPreview } from './preview-scene';

interface Props {
  selected: number;
  reduced: boolean;
  colors: readonly string[];
  labels: string[];
  onReady: () => void;
  ink: string;
  onPick: (index: number) => void;
  onFailure: () => void;
  dom?: DOMProps;
}

export default function RoutePreview({ selected, reduced, colors, labels, ink, onPick, onFailure, onReady }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof mountPreview> | null>(null);
  const aim = useEffectEvent(() => scene.current?.aim(selected, reduced));
  const fail = useEffectEvent(onFailure);
  const ready = useEffectEvent(onReady);
  useEffect(() => {
    let disposed = false;
    // Let the guide render before the browser downloads the preview mesh.
    import('./preview-scene').then(async ({ mountPreview, loadPictures }) => {
      const images = await loadPictures();
      if (disposed || !host.current) return;
      scene.current = mountPreview(host.current, images);
      aim();
      ready();
    }).catch(() => { if (!disposed) fail(); });
    const canvas = host.current!.querySelector('canvas')!;
    const lost = () => fail();
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      disposed = true;
      canvas.removeEventListener('webglcontextlost', lost);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => { aim(); }, [selected, reduced]);

  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%' } as const;
  return (
    <div ref={host} tabIndex={0} aria-label="Date Wall. Drag or use the arrow keys to rotate."
      style={{ ...fill, touchAction: 'pan-y', cursor: 'grab', userSelect: 'none', overflow: 'hidden' }}>
      <canvas aria-hidden style={fill} />
      <svg aria-hidden style={fill}>
        {labels.map((name, i) => (
          <g key={name} opacity={selected < 0 || i === selected ? 1 : 0.38} strokeLinejoin="round" fill="none">
            <polyline stroke={ink} strokeWidth={selected === i ? 9 : 6} />
            <polyline stroke={colors[i]} strokeWidth={selected === i ? 5 : 3} />
            <circle r={4.5} stroke={ink} strokeWidth={1.8} fill={colors[i]} />
          </g>
        ))}
      </svg>
      {labels.map((name, i) => (
        <button key={name} aria-label={name} aria-pressed={i === selected} onClick={() => onPick(i)}
          style={{ position: 'absolute', left: 0, top: 0, visibility: 'hidden', width: 38, height: 56, padding: 0,
            display: 'grid', placeItems: 'center', border: 0, background: 'none', color: ink, cursor: 'pointer',
            opacity: selected < 0 || selected === i ? 1 : 0.68 }}>
          <span style={{ display: 'grid', placeItems: 'center', background: colors[i], width: 23, height: 23,
            borderRadius: '50%', font: 'bold 12px sans-serif', border: '2px solid ' + ink,
            outline: i === selected ? '2px solid white' : undefined }}>{i + 4}</span>
        </button>
      ))}
    </div>
  );
}
