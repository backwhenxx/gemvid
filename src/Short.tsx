import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Timeline, TimedScene} from './types';
import {Captions} from './components/Captions';
import {BrandMark, Grain, Vignette} from './components/Brand';
import {C, applyPalette, expoOut} from './lib/theme';
import {HookScene} from './scenes/HookScene';
import {NumberScene} from './scenes/NumberScene';
import {Model3DScene} from './scenes/Model3DScene';
import {Physics3DScene} from './scenes/Physics3DScene';
import {Physics2DScene} from './scenes/Physics2DScene';
import {DrawScene} from './scenes/DrawScene';
import {ImageScene} from './scenes/ImageScene';
import {VideoScene} from './scenes/VideoScene';
import {OutroScene} from './scenes/OutroScene';
import {SectionScene} from './scenes/SectionScene';
import {GaugeScene} from './scenes/GaugeScene';
import {Fan3DScene} from './scenes/Fan3DScene';
import {SlamScene} from './scenes/SlamScene';
import {DamScene} from './scenes/dam/DamScene';
import {TrenchScene} from './scenes/trench/TrenchScene';
import {SepticScene} from './scenes/septic/SepticScene';
import {TowerScene} from './scenes/tower/TowerScene';
import {SubwayScene} from './scenes/subway/SubwayScene';
import {SteamScene} from './scenes/steam/SteamScene';
import {ShanghaiScene} from './scenes/shanghai/ShanghaiScene';
import {PanamaScene} from './scenes/panama/PanamaScene';
import {YakhScene} from './scenes/yakh/YakhScene';
import {MayakScene} from './scenes/mayak/MayakScene';
import {AviaScene} from './scenes/avia/AviaScene';
import {TonnelScene} from './scenes/tonnel/TonnelScene';
import {KolesoScene} from './scenes/koleso/KolesoScene';
import {OkopScene} from './scenes/okop/OkopScene';
import {SkvScene} from './scenes/skv/SkvScene';
import {OzeroScene} from './scenes/ozero/OzeroScene';
import {PromScene} from './scenes/prom/PromScene';
import {LabScene} from './scenes/lab/LabScene';
import {FsScene} from './scenes/fs/FsScene';
import {WordCaptions} from './components/WordCaptions';

export type SceneProps = {
  scene: TimedScene;
  prev: TimedScene | null;
  base: string;
  accent: string;
  durationInFrames: number;
  // Видимая длина сцены (без 10 кадров нахлёста под следующую). Все движения считать по ней: p = frame / life.
  life?: number;
};

const REGISTRY: Record<string, React.FC<SceneProps>> = {
  hook: HookScene,
  number: NumberScene,
  model3d: Model3DScene,
  physics3d: Physics3DScene,
  physics2d: Physics2DScene,
  draw: DrawScene,
  image: ImageScene,
  video: VideoScene,
  outro: OutroScene,
  section: SectionScene,
  gauge: GaugeScene,
  fan3d: Fan3DScene,
  slam: SlamScene,
  dam: DamScene,
  trench: TrenchScene,
  septic: SepticScene,
  tower: TowerScene,
  subway: SubwayScene,
  steam: SteamScene,
  shanghai: ShanghaiScene,
  panama: PanamaScene,
  yakh: YakhScene,
  mayak: MayakScene,
  avia: AviaScene,
  tonnel: TonnelScene,
  koleso: KolesoScene,
  okop: OkopScene,
  skv: SkvScene,
  ozero: OzeroScene,
  prom: PromScene,
  lab: LabScene,
  fs: FsScene,
};

// Переход «рост из точки»: новая сцена раскрывается кругом поверх предыдущей. Без кроссфейдов.
const TR = 10;
const Grow: React.FC<{on: boolean; at: [number, number]; children: React.ReactNode}> = ({on, at, children}) => {
  const frame = useCurrentFrame();
  const r = on ? expoOut(frame / TR) * 2300 : 4000;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, clipPath: on && frame < TR ? `circle(${r}px at ${at[0]}px ${at[1]}px)` : undefined}}>
      {children}
    </AbsoluteFill>
  );
};

const BrandUntil: React.FC<{until: number}> = ({until}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps < until ? <BrandMark /> : null;
};

export const Short: React.FC<{timeline: Timeline}> = ({timeline}) => {
  const {fps, width: VW, height: VH} = useVideoConfig();
  applyPalette(timeline.palette);
  const {scenes, base, accent} = timeline;
  const outro = scenes.find((s) => s.type === 'outro');

  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      {scenes.map((s, i) => {
        const from = Math.round(s.start * fps);
        const isLast = i === scenes.length - 1;
        const life = Math.max(1, Math.round(s.end * fps) - from);
        const dur = life + (isLast ? 0 : TR);
        const C2 = REGISTRY[s.type] ?? SlamScene;
        const grow = i > 0 && !s.props.cont;
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={`${i + 1}. ${s.type}`}>
            <Grow on={grow} at={s.props.growAt ?? [VW / 2, VH * 0.45]}>
              <C2 scene={s} prev={scenes[i - 1] ?? null} base={base} accent={accent} durationInFrames={dur} life={life} />
            </Grow>
          </Sequence>
        );
      })}

      <Vignette />
      <Grain />
      {/* знак «ШТА?!» убран (Денис 27.11: ферма из 5 каналов) */}
      {timeline.captionStyle === 'word' ? (
        <WordCaptions words={timeline.words} y={VW > VH ? 930 : 1120} size={VW > VH ? 58 : 64} />
      ) : (
        <Captions words={timeline.words} keys={timeline.keys} hideFrom={outro ? outro.start : undefined} />
      )}

      {timeline.voice ? <Audio src={staticFile(`${base}/${timeline.voice}`)} /> : null}
      {timeline.music ? <Audio src={staticFile(timeline.music.file)} volume={timeline.music.volume} loop /> : null}
      {(timeline.ambience ?? []).map((a, i) => {
        const from = Math.round(a.from * fps);
        const dur = Math.max(1, Math.round(a.to * fps) - from);
        return (
          <Sequence key={`amb${i}`} from={from} durationInFrames={dur} name="фон" layout="none">
            <Audio src={staticFile(a.file)} loop volume={(f) => a.volume * Math.min(1, f / 36, (dur - f) / 36)} />
          </Sequence>
        );
      })}
      {timeline.sfx.map((c, i) => (
        <Sequence key={`sfx${i}`} from={Math.max(0, Math.round(c.at * fps))} name="sfx" layout="none">
          {/* огибающая: 3 кадра на вход, плавный хвост ~40 % длины — никаких щелчков и обрывов (Денис 10.12) */}
          <Audio
            src={staticFile(c.file)}
            volume={(f) => {
              const n = Math.round((c.len ?? 0) * fps);
              const tail = Math.max(10, Math.round(n * 0.4));
              const out = n > 0 ? Math.max(0, Math.min(1, (n - f) / tail)) : 1;
              return c.volume * Math.min(1, (f + 1) / 3) * out * out;
            }}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

export type {TimedScene};
