import React from "react";
import {
  AbsoluteFill,
  Composition,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
} from "remotion";

// ---------- Theme ----------
const BG = "#F7F3EA";
const INK = "#1B1B1B";
const BLUE = "#2F6BFF";
const GREEN = "#1FA971";
const RED = "#E5484D";
const YELLOW = "#F5B700";
const FONT = "'Helvetica Neue', Helvetica, Arial, 'DejaVu Sans', sans-serif";

const EASE = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// progress 0..1 of a window [start, start+dur] on the local frame
const prog = (frame: number, start: number, dur: number) =>
  interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: EASE });

// ---------- Stick figure ----------
type Mood = "shock" | "happy" | "think";

const StickFigure: React.FC<{ mood: Mood; scale?: number }> = ({
  mood,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 6) * 5;
  const wave = Math.sin(frame / 5) * 14;
  const armL = mood === "shock" ? -150 + wave : mood === "happy" ? -140 - wave : -120;
  const armR = mood === "shock" ? 150 - wave : mood === "happy" ? 140 + wave : 90;
  const arm = (angle: number) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return { x: 150 + Math.cos(rad) * 85, y: 160 + Math.sin(rad) * 85 };
  };
  const L = arm(armL);
  const R = arm(armR);
  return (
    <svg
      width={300 * scale}
      height={440 * scale}
      viewBox="0 0 300 440"
      style={{ translate: `0px ${bob}px` }}
    >
      <g stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none">
        <circle cx={150} cy={70} r={46} fill={BG} />
        <line x1={150} y1={116} x2={150} y2={290} />
        <line x1={150} y1={160} x2={L.x} y2={L.y} />
        <line x1={150} y1={160} x2={R.x} y2={R.y} />
        <line x1={150} y1={290} x2={105} y2={420} />
        <line x1={150} y1={290} x2={195} y2={420} />
        <circle cx={133} cy={62} r={3} fill={INK} />
        <circle cx={167} cy={62} r={3} fill={INK} />
        {mood === "shock" && <ellipse cx={150} cy={90} rx={9} ry={13} fill={INK} />}
        {mood === "happy" && <path d="M128 84 Q150 106 172 84" />}
        {mood === "think" && <line x1={134} y1={90} x2={166} y2={90} />}
      </g>
      {mood === "shock" && (
        <g stroke={RED} strokeWidth={6} strokeLinecap="round">
          <line x1={215} y1={30} x2={240} y2={12} />
          <line x1={225} y1={60} x2={255} y2={58} />
          <line x1={85} y1={30} x2={60} y2={12} />
        </g>
      )}
    </svg>
  );
};

// ---------- Shared building blocks ----------
const Caption: React.FC<{ tag?: string; tagColor?: string; text: string }> = ({
  tag,
  tagColor = BLUE,
  text,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, 0, 14);
  return (
    <div
      style={{
        position: "absolute",
        top: 130,
        left: 60,
        right: 60,
        opacity: p,
        translate: `0px ${(1 - p) * 40}px`,
        textAlign: "center",
        fontFamily: FONT,
      }}
    >
      {tag && (
        <div
          style={{
            display: "inline-block",
            background: tagColor,
            color: "white",
            fontWeight: 900,
            fontSize: 66,
            letterSpacing: 2,
            padding: "10px 36px",
            borderRadius: 24,
            marginBottom: 28,
          }}
        >
          {tag}
        </div>
      )}
      <div style={{ color: INK, fontWeight: 900, fontSize: 76, lineHeight: 1.12 }}>
        {text}
      </div>
    </div>
  );
};

const Figure: React.FC<{ mood: Mood }> = ({ mood }) => (
  <div style={{ position: "absolute", left: 40, bottom: 170 }}>
    <StickFigure mood={mood} scale={0.9} />
  </div>
);

const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      position: "absolute",
      top: 560,
      left: 60,
      right: 60,
      height: 760,
      fontFamily: FONT,
    }}
  >
    {children}
  </div>
);

const Coin: React.FC<{ x: number; y: number; size?: number }> = ({ x, y, size = 80 }) => (
  <div
    style={{
      position: "absolute",
      left: x - size / 2,
      top: y - size / 2,
      width: size,
      height: size,
      borderRadius: "50%",
      background: YELLOW,
      border: `7px solid ${INK}`,
      boxSizing: "border-box",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontWeight: 900,
      fontSize: size * 0.5,
      color: INK,
      fontFamily: FONT,
    }}
  >
    $
  </div>
);

const Jar: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      border: `9px solid ${INK}`,
      borderTop: "none",
      borderRadius: "0 0 50px 50px",
      boxSizing: "border-box",
    }}
  />
);

// ---------- Scenes ----------
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const slide = prog(frame, 0, 18);
  const shake = Math.sin(frame * 1.7) * 6 * (frame > 18 ? 1 : 0);
  const count = Math.round(interpolate(frame, [4, 36], [0, 5000], { ...clamp, easing: EASE }));
  return (
    <AbsoluteFill>
      <Caption text="Why is my insurance not paying?" />
      <Figure mood="shock" />
      <Stage>
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 60,
            width: 780,
            height: 620,
            background: "white",
            border: `9px solid ${INK}`,
            borderRadius: 18,
            boxSizing: "border-box",
            padding: 50,
            translate: `${(1 - slide) * 900 + shake}px 0px`,
            rotate: "-3deg",
          }}
        >
          <div style={{ fontWeight: 900, fontSize: 54, color: INK, letterSpacing: 3 }}>
            HOSPITAL BILL
          </div>
          <div style={{ height: 8, background: INK, margin: "26px 0" }} />
          <div style={{ height: 22, background: "#DDD", margin: "18px 0", width: "80%" }} />
          <div style={{ height: 22, background: "#DDD", margin: "18px 0", width: "60%" }} />
          <div style={{ fontWeight: 900, fontSize: 150, color: RED, marginTop: 70, textAlign: "center" }}>
            ${count.toLocaleString("en-US")}
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN"];

const Premium: React.FC = () => {
  const frame = useCurrentFrame();
  const stepLen = 28;
  const jarBottom = 700;
  return (
    <AbsoluteFill>
      <Caption tag="PREMIUM" text="You pay this every month just to HAVE insurance" />
      <Figure mood="think" />
      <Stage>
        <Jar x={340} y={380} w={400} h={jarBottom - 380} />
        {MONTHS.map((m, i) => {
          const start = 10 + i * stepLen;
          const p = interpolate(frame, [start, start + 22], [0, 1], {
            ...clamp,
            easing: Easing.bezier(0.5, 0, 0.9, 0.6),
          });
          const landY = jarBottom - 50 - (i % 2 === 0 ? 0 : 0) - Math.floor(i / 2) * 64;
          const x = 440 + (i % 2) * 120 + (i % 3) * 8;
          const y = interpolate(p, [0, 1], [-120, landY]);
          const labelOpacity = interpolate(frame, [start - 6, start, start + 20, start + 26], [0, 1, 1, 0], clamp);
          return (
            <React.Fragment key={m}>
              {frame >= start - 4 && <Coin x={x} y={y} />}
              <div
                style={{
                  position: "absolute",
                  left: 780,
                  top: 80,
                  fontWeight: 900,
                  fontSize: 70,
                  color: BLUE,
                  opacity: labelOpacity,
                }}
              >
                {m}
              </div>
            </React.Fragment>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

const Deductible: React.FC = () => {
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [20, 170], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const done = fill >= 1;
  const amount = Math.round(fill * 1500);
  const pulse = done ? 1 + Math.sin(frame / 3) * 0.04 : 1;
  return (
    <AbsoluteFill>
      <Caption
        tag="DEDUCTIBLE"
        tagColor={RED}
        text="Before insurance helps with most care, you pay this much first"
      />
      <Figure mood={done ? "happy" : "think"} />
      <Stage>
        <div
          style={{
            position: "absolute",
            top: 40,
            left: 0,
            right: 0,
            textAlign: "center",
            fontWeight: 900,
            fontSize: 150,
            color: done ? GREEN : INK,
            scale: pulse,
          }}
        >
          ${amount.toLocaleString("en-US")}
        </div>
        <div
          style={{
            position: "absolute",
            top: 290,
            left: 20,
            right: 20,
            height: 110,
            border: `9px solid ${INK}`,
            borderRadius: 60,
            overflow: "hidden",
            background: "white",
            boxSizing: "border-box",
          }}
        >
          <div style={{ width: `${fill * 100}%`, height: "100%", background: done ? GREEN : RED }} />
        </div>
        <div
          style={{
            position: "absolute",
            top: 450,
            left: 0,
            right: 0,
            textAlign: "center",
            fontWeight: 900,
            fontSize: 60,
            color: done ? GREEN : "#888",
            opacity: done ? 1 : 0.7,
          }}
        >
          {done ? "Now insurance joins in" : "You pay first"}
        </div>
        <div style={{ position: "absolute", top: 600, left: 0, right: 0, textAlign: "center", fontSize: 38, color: "#888", fontWeight: 700 }}>
          example amount
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const Split: React.FC = () => {
  const frame = useCurrentFrame();
  const open = prog(frame, 40, 30);
  return (
    <AbsoluteFill>
      <Caption tag="COST SHARING" text={'Then you share the cost, say 80 / 20'} />
      <Figure mood="think" />
      <Stage>
        <div style={{ position: "absolute", top: 120, left: 40, right: 40, height: 220, display: "flex" }}>
          <div
            style={{
              width: "80%",
              background: GREEN,
              border: `9px solid ${INK}`,
              borderRadius: 24,
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontWeight: 900,
              fontSize: 68,
              translate: `${-open * 22}px 0px`,
            }}
          >
            INSURANCE 80%
          </div>
          <div
            style={{
              width: "20%",
              background: BLUE,
              border: `9px solid ${INK}`,
              borderRadius: 24,
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontWeight: 900,
              fontSize: 52,
              translate: `${open * 22}px 0px`,
            }}
          >
            YOU
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            top: 440,
            right: 60,
            width: 300,
            textAlign: "center",
            fontWeight: 900,
            fontSize: 150,
            color: BLUE,
            opacity: open,
          }}
        >
          20%
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const Cap: React.FC = () => {
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [20, 150], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const hit = fill >= 1;
  const gaugeH = 560;
  const label = prog(frame, 150, 14);
  return (
    <AbsoluteFill>
      <Caption
        tag="OUT-OF-POCKET MAX"
        tagColor={GREEN}
        text="There's a yearly cap. Hit it, and insurance pays covered care in full"
      />
      <Figure mood={hit ? "happy" : "think"} />
      <Stage>
        <div
          style={{
            position: "absolute",
            left: 440,
            top: 70,
            width: 220,
            height: gaugeH,
            border: `9px solid ${INK}`,
            borderRadius: 24,
            overflow: "hidden",
            background: "white",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              position: "absolute",
              bottom: 0,
              width: "100%",
              height: `${fill * 100}%`,
              background: hit ? GREEN : RED,
            }}
          />
        </div>
        <div
          style={{
            position: "absolute",
            left: 380,
            top: 58,
            width: 340,
            height: 12,
            background: INK,
          }}
        />
        <div style={{ position: "absolute", left: 740, top: 20, fontWeight: 900, fontSize: 64, color: INK }}>
          CAP
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 680,
            textAlign: "center",
            fontWeight: 900,
            fontSize: 66,
            color: GREEN,
            opacity: label,
            translate: `0px ${(1 - label) * 30}px`,
          }}
        >
          Insurance pays 100%
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const NoPremium: React.FC = () => {
  const frame = useCurrentFrame();
  const x = prog(frame, 60, 16);
  return (
    <AbsoluteFill>
      <Caption text="Premiums don't count toward that cap" />
      <Figure mood="think" />
      <Stage>
        <Jar x={40} y={260} w={300} h={300} />
        {[0, 1, 2].map((i) => (
          <Coin key={i} x={140 + i * 70} y={500 - (i % 2) * 60} size={70} />
        ))}
        <div style={{ position: "absolute", left: 40, top: 600, width: 300, textAlign: "center", fontWeight: 900, fontSize: 50, color: BLUE }}>
          PREMIUMS
        </div>
        <div style={{ position: "absolute", left: 370, top: 380, fontWeight: 900, fontSize: 140, color: INK }}>
          →
        </div>
        <div
          style={{
            position: "absolute",
            left: 640,
            top: 120,
            width: 190,
            height: 440,
            border: `9px solid ${INK}`,
            borderRadius: 24,
            boxSizing: "border-box",
            background: "white",
          }}
        />
        <div style={{ position: "absolute", left: 600, top: 108, width: 270, height: 12, background: INK }} />
        <div style={{ position: "absolute", left: 630, top: 600, width: 210, textAlign: "center", fontWeight: 900, fontSize: 50, color: GREEN }}>
          CAP
        </div>
        <svg
          width={1000}
          height={700}
          style={{ position: "absolute", left: 0, top: 0, opacity: x }}
        >
          <g stroke={RED} strokeWidth={26} strokeLinecap="round">
            <line x1={420} y1={250} x2={420 + 160 * x} y2={250 + 260 * x} />
            <line x1={580} y1={250} x2={580 - 160 * x} y2={250 + 260 * x} />
          </g>
        </svg>
      </Stage>
    </AbsoluteFill>
  );
};

const Close: React.FC = () => {
  const frame = useCurrentFrame();
  const items = [
    { n: "1", t: "PREMIUM", c: BLUE },
    { n: "2", t: "DEDUCTIBLE", c: RED },
    { n: "3", t: "OUT-OF-POCKET MAX", c: GREEN },
  ];
  return (
    <AbsoluteFill>
      <Caption text="Know these three numbers before you pick a plan" />
      <Figure mood="happy" />
      <Stage>
        {items.map((it, i) => {
          const p = prog(frame, 10 + i * 18, 16);
          return (
            <div
              key={it.n}
              style={{
                position: "absolute",
                top: 40 + i * 190,
                left: 40,
                right: 40,
                height: 150,
                background: it.c,
                border: `9px solid ${INK}`,
                borderRadius: 30,
                boxSizing: "border-box",
                color: "white",
                fontWeight: 900,
                fontSize: 54,
                display: "flex",
                alignItems: "center",
                paddingLeft: 50,
                opacity: p,
                translate: `${(1 - p) * 300}px 0px`,
              }}
            >
              {it.n}. {it.t}
            </div>
          );
        })}
      </Stage>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 120,
          textAlign: "center",
          fontFamily: FONT,
          fontSize: 34,
          fontWeight: 700,
          color: "#666",
        }}
      >
        Educational only, not financial advice.
      </div>
    </AbsoluteFill>
  );
};

// ---------- Timeline ----------
const FPS = 30;
const SCENES: { id: string; seconds: number; C: React.FC }[] = [
  { id: "hook", seconds: 4, C: Hook },
  { id: "premium", seconds: 7, C: Premium },
  { id: "deductible", seconds: 8, C: Deductible },
  { id: "split", seconds: 8, C: Split },
  { id: "cap", seconds: 9, C: Cap },
  { id: "nopremium", seconds: 6, C: NoPremium },
  { id: "close", seconds: 6, C: Close },
];
const TOTAL = SCENES.reduce((s, x) => s + x.seconds, 0) * FPS;

export const Video1: React.FC = () => {
  let at = 0;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {SCENES.map(({ id, seconds, C }) => {
        const from = at;
        at += seconds * FPS;
        return (
          <Sequence key={id} from={from} durationInFrames={seconds * FPS} name={id}>
            <C />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

export const MyComposition = () => (
  <Composition
    id="Video1"
    component={Video1}
    durationInFrames={TOTAL}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
