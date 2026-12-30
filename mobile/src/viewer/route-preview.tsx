'use dom';

import { type DOMImperativeFactory, type DOMProps, useDOMImperativeHandle } from 'expo/dom';
import { type Ref, useEffect, useEffectEvent, useRef } from 'react';

import { loadPictures, mountPreview } from './preview-scene';

export interface PreviewRef extends DOMImperativeFactory {
  scroll: DOMImperativeFactory[string];
}

interface Props {
  animated: boolean;
  ref?: Ref<PreviewRef>;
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

export default function RoutePreview({ ref, animated, selected, reduced, colors, labels, ink, onPick, onFailure, onReady }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof mountPreview> | null>(null);
  useDOMImperativeHandle(ref ?? null, () => ({
    scroll(...args) { scene.current?.scroll(Number(args[0])); },
  }), []);
  const aim = useEffectEvent(() => scene.current?.aim(selected, reduced, animated));
  const fail = useEffectEvent(onFailure);
  const ready = useEffectEvent(onReady);
  useEffect(() => {
    let disposed = false;
    loadPictures().then((images) => {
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
  useEffect(() => { aim(); }, [selected, reduced, animated]);

  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%' } as const;
  return (
    <div ref={host} tabIndex={0} aria-label="Date Wall. Drag or use the arrow keys to rotate."
      style={{ ...fill, touchAction: 'pan-y', cursor: 'grab', userSelect: 'none', overflow: 'hidden' }}>
      <canvas aria-hidden style={fill} />
      <svg aria-hidden style={fill}>
        {labels.map((name, i) => (
          <g key={name} opacity={selected < 0 || i === selected ? 1 : 0.38} strokeLinejoin="round" strokeLinecap="round" fill="none">
            <polyline stroke={colors[i]} strokeOpacity={0.24} strokeWidth={selected === i ? 8 : 5} />
            <polyline stroke={colors[i]} strokeWidth={selected === i ? 3.4 : 2.1} />
          </g>
        ))}
      </svg>
      {labels.map((name, i) => (
        <button key={name} aria-label={name} aria-pressed={i === selected} onClick={() => onPick(i)}
          style={{ position: 'absolute', left: 0, top: 0, visibility: 'hidden', width: 38, height: 56, padding: 0,
            display: 'grid', placeItems: 'center', border: 0, background: 'none', color: ink, cursor: 'pointer',
            opacity: selected < 0 || selected === i ? 1 : 0.68 }}>
          <span style={{ display: 'grid', placeItems: 'center', background: colors[i], width: 23, height: 23,
            borderRadius: '50%', font: 'bold 12px sans-serif', boxShadow: '0 1px 4px #14201d70',
            outline: i === selected ? '2px solid white' : undefined }}>{i + 4}</span>
        </button>
      ))}
    </div>
  );
}
