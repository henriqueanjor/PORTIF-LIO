import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, useSpring, AnimatePresence, useMotionValue, useVelocity, useAnimationFrame } from "motion/react";
import Lenis from "lenis";

/* ─── NOISE SHADER CANVAS ─────────────────────────────────── */
function NoiseCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let frame;
    let t = 0;
    const render = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const img = ctx.createImageData(canvas.width, canvas.height);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = Math.random() * 18;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
        img.data[i + 3] = 28;
      }
      ctx.putImageData(img, 0, 0);
      t++;
      frame = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 1, mixBlendMode: "overlay" }} />;
}

/* ─── MAGNETIC BLOB CURSOR ─────────────────────────────────── */
function BlobCursor() {
  const blobRef = useRef(null);
  const dotRef = useRef(null);
  const pos = useRef({ x: 0, y: 0 });
  const curr = useRef({ x: 0, y: 0 });
  const scale = useRef(1);
  const targetScale = useRef(1);
  useEffect(() => {
    const onMove = (e) => { pos.current = { x: e.clientX, y: e.clientY }; };
    const onOver = (e) => {
      const t = e.target.closest("a,button,[data-magnetic]");
      targetScale.current = t ? 2.8 : 1;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseover", onOver);
    let raf;
    const loop = () => {
      curr.current.x += (pos.current.x - curr.current.x) * 0.12;
      curr.current.y += (pos.current.y - curr.current.y) * 0.12;
      scale.current += (targetScale.current - scale.current) * 0.1;
      if (blobRef.current) {
        blobRef.current.style.transform = `translate(${curr.current.x - 22}px,${curr.current.y - 22}px) scale(${scale.current})`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${pos.current.x - 3}px,${pos.current.y - 3}px)`;
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseover", onOver); };
  }, []);
  return (
    <>
      <div ref={blobRef} style={{ position:"fixed", width:44, height:44, borderRadius:"50%", border:"1.5px solid rgba(255,255,255,0.35)", pointerEvents:"none", zIndex:9999, willChange:"transform", transition:"border-color 0.3s", mixBlendMode:"difference" }} />
      <div ref={dotRef} style={{ position:"fixed", width:6, height:6, borderRadius:"50%", background:"white", pointerEvents:"none", zIndex:9999, willChange:"transform", mixBlendMode:"difference" }} />
    </>
  );
}

/* ─── GLITCH TEXT ─────────────────────────────────────────── */
function GlitchText({ text, className, style }) {
  const [glitching, setGlitching] = useState(false);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%";
  const [display, setDisplay] = useState(text);
  useEffect(() => {
    const id = setInterval(() => {
      if (Math.random() > 0.97) {
        setGlitching(true);
        let iter = 0;
        const inner = setInterval(() => {
          setDisplay(text.split("").map((c, i) => i < iter ? text[i] : (c === " " ? " " : chars[Math.floor(Math.random() * chars.length)])).join(""));
          if (iter >= text.length) { clearInterval(inner); setGlitching(false); }
          iter += 0.7;
        }, 30);
      }
    }, 800);
    return () => clearInterval(id);
  }, [text]);
  return <span className={className} style={{ ...style, position:"relative" }} data-text={text}>{display}{glitching && <span style={{ position:"absolute", inset:0, color:"#FF3B3B", clipPath:"inset(40% 0 40% 0)", left:3, opacity:0.7, pointerEvents:"none" }}>{display}</span>}</span>;
}

/* ─── LIQUID TEXT REVEAL ────────────────────────────────────── */
function LiquidReveal({ children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 95%", "start 40%"] });
  const y = useTransform(scrollYProgress, [0, 1], ["105%", "0%"]);
  const skew = useTransform(scrollYProgress, [0, 1], [8, 0]);
  return (
    <div ref={ref} style={{ overflow:"hidden", display:"inline-block" }}>
      <motion.div style={{ y, skewY: skew }}>{children}</motion.div>
    </div>
  );
}

/* ─── DISTORTED SVG BLOB ────────────────────────────────────── */
function AnimatedBlob({ color, size = 500, style }) {
  const pathRef = useRef(null);
  useEffect(() => {
    let t = 0;
    let raf;
    const pts = 6;
    const animate = () => {
      t += 0.008;
      const r = size / 2;
      const cx = size / 2, cy = size / 2;
      const points = Array.from({ length: pts }, (_, i) => {
        const angle = (i / pts) * Math.PI * 2;
        const noise = 0.35 + 0.18 * Math.sin(t * 1.3 + i * 2.1) + 0.12 * Math.cos(t * 0.7 + i * 3.7);
        const dist = r * noise;
        return [cx + dist * Math.cos(angle), cy + dist * Math.sin(angle)];
      });
      // Curva fechada e suave: cada segmento usa o ponto atual como controle
      // e o meio do segmento seguinte como destino (Q precisa de DOIS pares).
      let d = "";
      for (let i = 0; i < pts; i++) {
        const p = points[i];
        const next = points[(i + 1) % pts];
        const mx = (p[0] + next[0]) / 2;
        const my = (p[1] + next[1]) / 2;
        if (i === 0) d += `M${mx.toFixed(2)},${my.toFixed(2)} `;
        else {
          d += `Q${p[0].toFixed(2)},${p[1].toFixed(2)} ${mx.toFixed(2)},${my.toFixed(2)} `;
        }
      }
      const first = points[0];
      const last = points[pts - 1];
      const mx0 = (last[0] + first[0]) / 2;
      const my0 = (last[1] + first[1]) / 2;
      d += `Q${last[0].toFixed(2)},${last[1].toFixed(2)} ${mx0.toFixed(2)},${my0.toFixed(2)} Z`;
      if (pathRef.current) pathRef.current.setAttribute("d", d);
      raf = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(raf);
  }, [size]);
  return (
    <svg width={size} height={size} style={{ ...style, position:"absolute", pointerEvents:"none" }} aria-hidden="true">
      <defs>
        <filter id={`blur-blob-${size}-${color.replace("#","")}`}>
          <feGaussianBlur stdDeviation="18" />
        </filter>
      </defs>
      <path ref={pathRef} fill={color} filter={`url(#blur-blob-${size}-${color.replace("#","")})`} opacity="0.55" />
    </svg>
  );
}

/* ─── FLOATING RUNE PARTICLES ────────────────────────────────── */
function RuneField() {
  const runes = "アイウエオカキクケコサシスセソ∆∑∏∂∇⊗⊕⋆✦★◆▲";
  const [particles] = useState(() =>
    Array.from({ length: 28 }, (_, i) => ({
      id: i,
      char: runes[Math.floor(Math.random() * runes.length)],
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 9 + Math.random() * 14,
      dur: 8 + Math.random() * 14,
      delay: Math.random() * 6,
      opacity: 0.06 + Math.random() * 0.12,
    }))
  );
  return (
    <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:2, overflow:"hidden" }}>
      {particles.map((p) => (
        <motion.div
          key={p.id}
          style={{
            position:"absolute", left:`${p.x}%`, top:`${p.y}%`,
            fontFamily:"monospace", fontSize:p.size, color:"white",
            opacity:p.opacity, userSelect:"none",
          }}
          animate={{ y: [0, -60, 0], x: [0, 20 * (p.id % 2 === 0 ? 1 : -1), 0], opacity:[p.opacity, p.opacity * 0.3, p.opacity] }}
          transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: "easeInOut" }}
        >
          {p.char}
        </motion.div>
      ))}
    </div>
  );
}

/* ─── VELOCITY SCROLL RIBBON ─────────────────────────────────── */
function wrap(min, max, v) {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
}

function VelocityMarquee({ items, baseVelocity = 3 }) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 400 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 5], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);
  const directionFactor = useRef(1);
  useAnimationFrame((t, delta) => {
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000) * 55;
    if (velocityFactor.get() < 0) directionFactor.current = -1;
    else if (velocityFactor.get() > 0) directionFactor.current = 1;
    moveBy += directionFactor.current * moveBy * velocityFactor.get();
    baseX.set(baseX.get() + moveBy);
  });
  return (
    <div style={{ overflow:"hidden", whiteSpace:"nowrap", display:"flex" }}>
      <motion.div style={{ x, display:"flex", gap: "3rem" }}>
        {[...Array(8)].map((_, i) => (
          <span key={i} style={{ display:"flex", gap:"3rem", alignItems:"center" }}>
            {items.map((item, j) => (
              <span key={j} style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"clamp(2.5rem,6vw,5rem)", fontWeight:700, fontStyle:"italic", color:"transparent", WebkitTextStroke:"1px rgba(255,255,255,0.18)", letterSpacing:"-0.02em" }}>{item}</span>
            ))}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ─── MORPHING PROJECT CARD ─────────────────────────────────── */
function ProjectCard({ number, title, tags, img, description, align }) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotX = useTransform(my, [-100, 100], [10, -10]);
  const rotY = useTransform(mx, [-100, 100], [-10, 10]);
  const smX = useSpring(rotX, { damping: 20, stiffness: 200 });
  const smY = useSpring(rotY, { damping: 20, stiffness: 200 });
  const onMove = (e) => {
    const r = cardRef.current.getBoundingClientRect();
    mx.set(e.clientX - r.left - r.width / 2);
    my.set(e.clientY - r.top - r.height / 2);
  };
  const onLeave = () => { mx.set(0); my.set(0); setHovered(false); };
  return (
    <motion.div
      ref={cardRef}
      className={`project-card ${align === "right" ? "is-right" : "is-left"}`}
      onMouseMove={onMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={onLeave}
      initial={{ opacity: 0, y: 80 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15%" }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      style={{ perspective: 1000 }}
    >
      <motion.div style={{ rotateX: smX, rotateY: smY, transformStyle:"preserve-3d", flex:"0 0 auto", width:"clamp(260px,38vw,520px)" }}>
        <div style={{ position:"relative", borderRadius:"clamp(12px,2vw,28px)", overflow:"hidden", aspectRatio:"4/3" }}>
          <motion.img
            src={img}
            alt={title}
            loading="lazy"
            style={{ width:"100%", height:"100%", objectFit:"cover", scale: hovered ? 1.08 : 1, transition:"scale 0.8s cubic-bezier(0.16,1,0.3,1)" }}
          />
          <motion.div style={{
            position:"absolute", inset:0,
            background: hovered ? "rgba(0,0,0,0.15)" : "rgba(0,0,0,0.45)",
            transition:"background 0.6s ease"
          }} />
          <div style={{ position:"absolute", top:"1.2rem", left:"1.5rem", fontFamily:"monospace", fontSize:"0.68rem", letterSpacing:"0.25em", color:"rgba(255,255,255,0.45)", textTransform:"uppercase" }}>
            {number}
          </div>
        </div>
      </motion.div>
      <div style={{ flex:1 }}>
        <div style={{ fontFamily:"monospace", fontSize:"0.65rem", letterSpacing:"0.3em", color:"rgba(255,255,255,0.35)", marginBottom:"1rem", textTransform:"uppercase" }}>
          {tags.join(" · ")}
        </div>
        <h3 style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"clamp(2rem,4vw,3.5rem)", fontWeight:700, lineHeight:0.9, letterSpacing:"-0.03em", color:"#fff", margin:"0 0 1.2rem", fontStyle:"italic" }}>
          {title}
        </h3>
        <p style={{ color:"rgba(255,255,255,0.42)", fontSize:"0.9rem", lineHeight:1.75, maxWidth:320, marginBottom:"2rem" }}>{description}</p>
        <motion.a
          href="#"
          data-magnetic
          whileHover={{ x: 8 }}
          transition={{ type:"spring", stiffness:300 }}
          style={{ display:"inline-flex", alignItems:"center", gap:"0.75rem", fontFamily:"monospace", fontSize:"0.7rem", letterSpacing:"0.25em", textTransform:"uppercase", color:"rgba(255,255,255,0.6)", textDecoration:"none", borderBottom:"1px solid rgba(255,255,255,0.15)", paddingBottom:"0.4rem" }}
        >
          Ver projeto <span style={{ fontSize:"1.1rem" }}>→</span>
        </motion.a>
      </div>
    </motion.div>
  );
}

/* ─── SKILL ORBIT ──────────────────────────────────────────── */
function SkillOrbit({ skills }) {
  return (
    <div style={{ position:"relative", width:"min(480px,90vw)", height:"min(480px,90vw)", margin:"0 auto" }}>
      {skills.map((s, i) => {
        const angle = (i / skills.length) * 360;
        return (
          <motion.div
            key={s}
            style={{ position:"absolute", top:"50%", left:"50%", transformOrigin:"center center" }}
            animate={{ rotate: [angle, angle + 360] }}
            transition={{ duration: 22 + i * 3, repeat: Infinity, ease: "linear" }}
          >
            <div style={{ transform: `translateX(clamp(100px,15vw,190px)) translateY(-50%)`, background:"rgba(255,255,255,0.04)", border:"0.5px solid rgba(255,255,255,0.12)", borderRadius:999, padding:"0.4rem 1rem", whiteSpace:"nowrap", fontFamily:"monospace", fontSize:"0.68rem", letterSpacing:"0.15em", color:"rgba(255,255,255,0.55)", textTransform:"uppercase" }}>
              {s}
            </div>
          </motion.div>
        );
      })}
      <div style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)", width:"min(130px,28vw)", height:"min(130px,28vw)", borderRadius:"50%", background:"rgba(255,255,255,0.03)", border:"0.5px solid rgba(255,255,255,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
        <span style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"clamp(2rem,4vw,3rem)", fontStyle:"italic", color:"rgba(255,255,255,0.7)" }}>LH</span>
      </div>
    </div>
  );
}

/* ─── PRELOADER ─────────────────────────────────────────────── */
function Preloader({ done }) {
  const [pct, setPct] = useState(0);
  const [exit, setExit] = useState(false);
  useEffect(() => {
    const timers = [];
    const id = setInterval(() => {
      setPct(p => {
        if (p >= 100) {
          clearInterval(id);
          timers.push(setTimeout(() => setExit(true), 500));
          timers.push(setTimeout(() => done(), 2100));
          return 100;
        }
        return Math.min(p + Math.floor(Math.random() * 9) + 2, 100);
      });
    }, 60);
    return () => { clearInterval(id); timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <AnimatePresence>
      {!exit ? (
        <motion.div
          key="preloader"
          exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 1.4, ease: [0.76, 0, 0.24, 1] } }}
          style={{ position:"fixed", inset:0, background:"#0a0a0a", zIndex:99999, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", fontFamily:"monospace" }}
        >
          <motion.div
            style={{ fontSize:"clamp(5rem,18vw,14rem)", fontFamily:"'Playfair Display',Georgia,serif", fontStyle:"italic", fontWeight:700, color:"rgba(255,255,255,0.08)", letterSpacing:"-0.05em", lineHeight:1, userSelect:"none" }}
          >
            {pct}
          </motion.div>
          <div style={{ width:"min(320px,60vw)", height:1, background:"rgba(255,255,255,0.08)", marginTop:"2.5rem", overflow:"hidden", borderRadius:999 }}>
            <motion.div style={{ height:"100%", background:"rgba(255,255,255,0.5)", width:`${pct}%`, transition:"width 0.1s linear" }} />
          </div>
          <div style={{ marginTop:"1.5rem", fontSize:"0.62rem", letterSpacing:"0.4em", color:"rgba(255,255,255,0.2)", textTransform:"uppercase" }}>
            Iniciando sistema
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ─── NAV ────────────────────────────────────────────────────── */
function Nav() {
  const { scrollY } = useScroll();
  const bg = useTransform(scrollY, [0, 80], ["rgba(10,10,10,0)", "rgba(10,10,10,0.92)"]);
  return (
    <motion.nav style={{ position:"fixed", top:0, left:0, right:0, zIndex:50, padding:"1.5rem clamp(1.5rem,5vw,4rem)", display:"flex", justifyContent:"space-between", alignItems:"center", background: bg, backdropFilter:"blur(8px)" }}>
      <span style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"1.8rem", fontStyle:"italic", color:"white", fontWeight:700, letterSpacing:"-0.03em" }}>LH.</span>
      <div className="nav-links" style={{ display:"flex", gap:"2.5rem", alignItems:"center" }}>
        {["Sobre","Projetos","Contato"].map(item => (
          <a key={item} href={`#${item.toLowerCase()}`} style={{ fontFamily:"monospace", fontSize:"0.65rem", letterSpacing:"0.25em", textTransform:"uppercase", color:"rgba(255,255,255,0.4)", textDecoration:"none" }} data-magnetic>{item}</a>
        ))}
        <div style={{ display:"flex", alignItems:"center", gap:"0.5rem" }}>
          <motion.div style={{ width:6, height:6, borderRadius:"50%", background:"#4ade80" }} animate={{ opacity:[1,0.3,1] }} transition={{ duration:2, repeat:Infinity }} />
          <span style={{ fontFamily:"monospace", fontSize:"0.6rem", letterSpacing:"0.2em", color:"rgba(255,255,255,0.3)", textTransform:"uppercase" }}>Disponível</span>
        </div>
      </div>
    </motion.nav>
  );
}

/* ─── HERO ────────────────────────────────────────────────────── */
function Hero() {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "35%"]);
  const textOp = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const blobY = useTransform(scrollYProgress, [0, 1], ["0%", "-20%"]);
  return (
    <section ref={heroRef} style={{ position:"relative", height:"160vh", background:"#0a0a0a" }}>
      <div style={{ position:"sticky", top:0, height:"100vh", overflow:"hidden", display:"flex", alignItems:"center" }}>
        <AnimatedBlob color="#1a0533" size={700} style={{ top:"-15%", left:"-10%", zIndex:0 }} />
        <AnimatedBlob color="#001a14" size={600} style={{ bottom:"-20%", right:"-5%", zIndex:0 }} />
        <RuneField />
        <motion.div style={{ position:"relative", zIndex:10, padding:"0 clamp(1.5rem,5vw,4rem)", width:"100%" }}>
          <motion.div style={{ y: textY, opacity: textOp }}>
            <div style={{ overflow:"hidden", marginBottom:"1rem" }}>
              <motion.div
                initial={{ y: "105%", skewY: 5 }}
                animate={{ y: 0, skewY: 0 }}
                transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
                style={{ fontFamily:"monospace", fontSize:"0.65rem", letterSpacing:"0.5em", color:"rgba(255,255,255,0.3)", textTransform:"uppercase" }}
              >
                Desenvolvedor Fullstack &amp; CS Student
              </motion.div>
            </div>
            <div style={{ overflow:"hidden" }}>
              <motion.h1
                initial={{ y: "105%", rotate: 3 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ duration: 1.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"clamp(4.5rem,14vw,13rem)", fontWeight:700, lineHeight:0.85, letterSpacing:"-0.04em", color:"white", margin:0 }}
              >
                <GlitchText text="LUIZ" />
              </motion.h1>
            </div>
            <div style={{ overflow:"hidden" }}>
              <motion.h1
                initial={{ y: "105%", rotate: -2 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ duration: 1.4, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"clamp(4.5rem,14vw,13rem)", fontWeight:700, fontStyle:"italic", lineHeight:0.85, letterSpacing:"-0.04em", color:"transparent", WebkitTextStroke:"1.5px rgba(255,255,255,0.65)", margin:"0 0 0 clamp(2rem,8vw,9rem)" }}
              >
                <GlitchText text="HENRIQUE" />
              </motion.h1>
            </div>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1, delay: 0.7 }}
              style={{ marginTop:"3rem", display:"flex", alignItems:"center", gap:"2rem" }}
            >
              <div style={{ width:"1px", height:60, background:"linear-gradient(to bottom, transparent, rgba(255,255,255,0.3), transparent)" }} />
              <p style={{ fontFamily:"monospace", fontSize:"0.72rem", lineHeight:1.8, color:"rgba(255,255,255,0.35)", letterSpacing:"0.05em", maxWidth:300 }}>
                Construindo sistemas que vivem<br/>na interseção entre lógica e artesanato.
              </p>
            </motion.div>
          </motion.div>
        </motion.div>
        <motion.div style={{ position:"absolute", bottom:"2rem", right:"-2rem", y: blobY, zIndex:3, transformOrigin:"center right" }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
            style={{ width:160, height:160 }}
          >
            <svg viewBox="0 0 160 160" width="160" height="160">
              <defs><path id="circle-path" d="M 80,80 m -60,0 a 60,60 0 1,1 120,0 a 60,60 0 1,1 -120,0" /></defs>
              <text fill="rgba(255,255,255,0.25)" fontSize="8.5" fontFamily="monospace" letterSpacing="4">
                <textPath href="#circle-path">RECIFE · BRASIL · FULLSTACK · CS · </textPath>
              </text>
            </svg>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── ABOUT ──────────────────────────────────────────────────── */
function About() {
  return (
    <section id="sobre" style={{ background:"#0a0a0a", padding:"clamp(5rem,12vw,10rem) clamp(1.5rem,5vw,4rem)", position:"relative", overflow:"hidden" }}>
      <AnimatedBlob color="#0d1a00" size={500} style={{ top:"0%", right:"-8%", zIndex:0 }} />
      <div style={{ position:"relative", zIndex:1, maxWidth:1200, margin:"0 auto" }}>
        <div className="grid-2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"clamp(3rem,8vw,8rem)", alignItems:"start" }}>
          <div>
            <div style={{ fontFamily:"monospace", fontSize:"0.6rem", letterSpacing:"0.4em", color:"rgba(255,255,255,0.3)", textTransform:"uppercase", marginBottom:"3rem" }}>01 — Filosofia</div>
            <div style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"clamp(1.8rem,3.5vw,3rem)", lineHeight:1.25, color:"white", fontWeight:400 }}>
              <LiquidReveal><span>Construindo soluções</span></LiquidReveal>{" "}
              <LiquidReveal><span style={{ fontStyle:"italic", color:"rgba(255,255,255,0.5)" }}>reais</span></LiquidReveal>{" "}
              <LiquidReveal><span>através de software</span></LiquidReveal>{" "}
              <LiquidReveal><span style={{ fontStyle:"italic", color:"rgba(255,255,255,0.5)" }}>e aprendizado contínuo.</span></LiquidReveal>
            </div>
            <motion.p
              initial={{ opacity:0, y:20 }}
              whileInView={{ opacity:1, y:0 }}
              viewport={{ once:true }}
              transition={{ duration:0.9, delay:0.3 }}
              style={{ marginTop:"2.5rem", color:"rgba(255,255,255,0.38)", fontSize:"0.88rem", lineHeight:1.9, fontFamily:"system-ui,sans-serif", maxWidth:420 }}
            >
              Estudante de Ciência da Computação na UNICAP — Recife. Especializado em Harvard CS50 e GenAI. Foco em backend robusto, performance e engenharia de sistemas que sobrevivem ao mundo real.
            </motion.p>
          </div>
          <SkillOrbit skills={["PHP","Java","C++","MySQL","React","JavaScript","CSS","Git","Linux","REST API","GenAI"]} />
        </div>
        <div className="grid-3" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"clamp(1rem,3vw,2rem)", marginTop:"clamp(4rem,8vw,7rem)" }}>
          {[
            { n:"4º", label:"Período UNICAP", sub:"Ciência da Computação" },
            { n:"CS50", label:"Harvard", sub:"+ GenAI Specialization" },
            { n:"∞", label:"Projetos reais", sub:"em produção" },
          ].map((s) => (
            <motion.div
              key={s.n}
              initial={{ opacity:0, y:30 }}
              whileInView={{ opacity:1, y:0 }}
              viewport={{ once:true }}
              transition={{ duration:0.8 }}
              style={{ borderTop:"0.5px solid rgba(255,255,255,0.1)", paddingTop:"1.5rem" }}
            >
              <div style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"clamp(2.5rem,5vw,4rem)", fontStyle:"italic", color:"white", lineHeight:1 }}>{s.n}</div>
              <div style={{ fontFamily:"monospace", fontSize:"0.65rem", letterSpacing:"0.2em", color:"rgba(255,255,255,0.55)", textTransform:"uppercase", marginTop:"0.75rem" }}>{s.label}</div>
              <div style={{ fontFamily:"monospace", fontSize:"0.6rem", letterSpacing:"0.1em", color:"rgba(255,255,255,0.25)", textTransform:"uppercase", marginTop:"0.3rem" }}>{s.sub}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── PROJECTS ────────────────────────────────────────────────── */
function Projects() {
  const projects = [
    { number:"001", title:"Pet Adopt", tags:["PHP","MySQL","Fullstack"], img:"https://images.unsplash.com/photo-1583337130417-3346a1be7dee?q=80&w=1200&auto=format&fit=crop", description:"Sistema web de adoção de animais com autenticação, dashboard e banco relacional completo.", align:"left" },
    { number:"002", title:"GPU Vision", tags:["C++","CUDA","Computer Vision"], img:"https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1200&auto=format&fit=crop", description:"Engine de processamento de imagem acelerado em GPU. Performance extrema com C++ e computação paralela.", align:"right" },
    { number:"003", title:"Financial Engine", tags:["C++","SQLite","Analysis"], img:"https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?q=80&w=1200&auto=format&fit=crop", description:"Motor de análise financeira de alta performance. Leitura de séries temporais e modelagem de risco.", align:"left" },
  ];
  return (
    <section id="projetos" style={{ background:"#0a0a0a", padding:"clamp(4rem,10vw,8rem) clamp(1.5rem,5vw,4rem)", position:"relative" }}>
      <AnimatedBlob color="#1a0020" size={600} style={{ top:"20%", left:"-15%", zIndex:0 }} />
      <div style={{ position:"relative", zIndex:1, maxWidth:1200, margin:"0 auto" }}>
        <div style={{ fontFamily:"monospace", fontSize:"0.6rem", letterSpacing:"0.4em", color:"rgba(255,255,255,0.3)", textTransform:"uppercase", marginBottom:"clamp(3rem,7vw,6rem)" }}>02 — Projetos selecionados</div>
        <div style={{ display:"flex", flexDirection:"column", gap:"clamp(5rem,12vw,10rem)" }}>
          {projects.map((p) => <ProjectCard key={p.number} {...p} />)}
        </div>
      </div>
    </section>
  );
}

/* ─── CONTACT ─────────────────────────────────────────────────── */
function Contact() {
  const links = [
    { label:"WhatsApp", val:"+55 87 99965-4026", href:"https://wa.me/5587999654026" },
    { label:"Email", val:"ldl.anjos228.lha@gmail.com", href:"mailto:ldl.anjos228.lha@gmail.com" },
    { label:"LinkedIn", val:"in/luiz-henrique", href:"https://www.linkedin.com/in/luiz-henrique-409604225/" },
    { label:"GitHub", val:"@henriqueanjor", href:"https://github.com/henriqueanjor" },
  ];
  return (
    <section id="contato" style={{ background:"#0a0a0a", padding:"clamp(5rem,12vw,10rem) clamp(1.5rem,5vw,4rem) clamp(3rem,6vw,5rem)", position:"relative", overflow:"hidden", borderTop:"0.5px solid rgba(255,255,255,0.05)" }}>
      <AnimatedBlob color="#001520" size={700} style={{ bottom:"-20%", right:"-10%", zIndex:0 }} />
      <div style={{ position:"relative", zIndex:1, maxWidth:1200, margin:"0 auto" }}>
        <div style={{ fontFamily:"monospace", fontSize:"0.6rem", letterSpacing:"0.4em", color:"rgba(255,255,255,0.3)", textTransform:"uppercase", marginBottom:"clamp(2rem,5vw,4rem)" }}>03 — Contato</div>
        <div className="grid-2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"clamp(3rem,8vw,8rem)", alignItems:"start" }}>
          <div>
            <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"clamp(3rem,8vw,7rem)", fontWeight:700, fontStyle:"italic", lineHeight:0.9, letterSpacing:"-0.04em", color:"transparent", WebkitTextStroke:"1px rgba(255,255,255,0.55)", margin:"0 0 1.5rem" }}>
              VAMOS<br/>CRIAR.
            </h2>
            <p style={{ fontFamily:"system-ui,sans-serif", fontSize:"0.88rem", color:"rgba(255,255,255,0.35)", lineHeight:1.9, maxWidth:360 }}>
              Movido pela curiosidade. Cada linha de código, uma tentativa de deixar o mundo um pouco mais inteligente.
            </p>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:"0.1rem" }}>
            {links.map((l, i) => (
              <motion.a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity:0, x:30 }}
                whileInView={{ opacity:1, x:0 }}
                viewport={{ once:true }}
                transition={{ duration:0.6, delay: i * 0.09 }}
                whileHover={{ x: 6 }}
                data-magnetic
                style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"1.4rem 0", borderBottom:"0.5px solid rgba(255,255,255,0.07)", textDecoration:"none", cursor:"pointer", gap:"1rem" }}
              >
                <span style={{ fontFamily:"monospace", fontSize:"0.62rem", letterSpacing:"0.3em", textTransform:"uppercase", color:"rgba(255,255,255,0.3)" }}>{l.label}</span>
                <span style={{ fontFamily:"monospace", fontSize:"0.75rem", color:"rgba(255,255,255,0.6)", letterSpacing:"0.05em" }}>{l.val}</span>
              </motion.a>
            ))}
          </div>
        </div>
        <div style={{ marginTop:"clamp(4rem,8vw,7rem)", display:"flex", justifyContent:"space-between", alignItems:"center", paddingTop:"2rem", borderTop:"0.5px solid rgba(255,255,255,0.05)", gap:"1rem", flexWrap:"wrap" }}>
          <span style={{ fontFamily:"monospace", fontSize:"0.6rem", letterSpacing:"0.2em", color:"rgba(255,255,255,0.2)", textTransform:"uppercase" }}>© {new Date().getFullYear()} Luiz Henrique</span>
          <span style={{ fontFamily:"monospace", fontSize:"0.6rem", letterSpacing:"0.15em", color:"rgba(255,255,255,0.2)", textTransform:"uppercase" }}>Desenvolvido com café ∞</span>
        </div>
      </div>
    </section>
  );
}

/* ─── ROOT ────────────────────────────────────────────────────── */
export default function Portfolio() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!loaded) return;
    const lenis = new Lenis({ duration:1.3, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    let raf;
    const loop = (time) => { lenis.raf(time); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, [loaded]);

  return (
    <>
      {!loaded && <Preloader done={() => setLoaded(true)} />}
      {loaded && (
        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:0.8 }}>
          <BlobCursor />
          <NoiseCanvas />
          <Nav />
          <Hero />
          <VelocityMarquee items={["FULLSTACK","BACKEND","C++","PHP","REACT","MYSQL","JAVA","CS50"]} baseVelocity={2.5} />
          <About />
          <VelocityMarquee items={["CONSTRUINDO","APRENDENDO","CRIANDO","EVOLUINDO","CODANDO"]} baseVelocity={-2} />
          <Projects />
          <Contact />
        </motion.div>
      )}
    </>
  );
}
