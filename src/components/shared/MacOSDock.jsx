import React, { useState, useRef, useCallback, useEffect } from 'react';

const MacOSDock = ({
  apps,
  onAppClick,
  openApps = [],
  isDark = true,
  className = '',
}) => {
  const [mouseX, setMouseX]               = useState(null);
  const [hoveredIndex, setHoveredIndex]   = useState(null);
  const [currentScales, setCurrentScales] = useState(apps.map(() => 1));
  const [currentPositions, setCurrentPositions] = useState([]);
  const dockRef          = useRef(null);
  const iconRefs         = useRef([]);
  const animFrameRef     = useRef(undefined);
  const lastMoveTime     = useRef(0);

  /* ── Responsive config ── */
  const getConfig = useCallback(() => {
    if (typeof window === 'undefined') return { baseIconSize: 56, maxScale: 1.75, effectWidth: 280 };
    const s = Math.min(window.innerWidth, window.innerHeight);
    if (s < 480) return { baseIconSize: Math.max(38, s * 0.08),  maxScale: 1.4,  effectWidth: s * 0.4  };
    if (s < 768) return { baseIconSize: Math.max(44, s * 0.07),  maxScale: 1.55, effectWidth: s * 0.35 };
    return               { baseIconSize: 56, maxScale: 1.8, effectWidth: 300 };
  }, []);

  const [config, setConfig] = useState(getConfig);
  const { baseIconSize, maxScale, effectWidth } = config;
  const minScale   = 1.0;
  const baseSpacing = Math.max(6, baseIconSize * 0.1);

  useEffect(() => {
    const onResize = () => setConfig(getConfig());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [getConfig]);

  /* ── Cosine magnification ── */
  const calcTargetScales = useCallback((mx) => {
    if (mx === null) return apps.map(() => minScale);
    return apps.map((_, i) => {
      const center = i * (baseIconSize + baseSpacing) + baseIconSize / 2;
      const minX = mx - effectWidth / 2;
      const maxX = mx + effectWidth / 2;
      if (center < minX || center > maxX) return minScale;
      const theta  = ((center - minX) / effectWidth) * 2 * Math.PI;
      const capped = Math.min(Math.max(theta, 0), 2 * Math.PI);
      return minScale + ((1 - Math.cos(capped)) / 2) * (maxScale - minScale);
    });
  }, [apps, baseIconSize, baseSpacing, effectWidth, maxScale, minScale]);

  const calcPositions = useCallback((scales) => {
    let x = 0;
    return scales.map((scale) => {
      const w  = baseIconSize * scale;
      const cx = x + w / 2;
      x += w + baseSpacing;
      return cx;
    });
  }, [baseIconSize, baseSpacing]);

  useEffect(() => {
    const s = apps.map(() => minScale);
    setCurrentScales(s);
    setCurrentPositions(calcPositions(s));
  }, [apps, calcPositions, minScale, config]);

  /* ── Animation loop (lerp) ── */
  const animate = useCallback(() => {
    const targetScales    = calcTargetScales(mouseX);
    const targetPositions = calcPositions(targetScales);
    const lerp = mouseX !== null ? 0.22 : 0.13;

    setCurrentScales(prev =>
      prev.map((s, i) => s + (targetScales[i]    - s)   * lerp));
    setCurrentPositions(prev =>
      prev.map((p, i) => p + (targetPositions[i] - p) * lerp));

    const needsMore =
      currentScales.some((s, i)  => Math.abs(s - targetScales[i])    > 0.002) ||
      currentPositions.some((p, i) => Math.abs(p - targetPositions[i]) > 0.1) ||
      mouseX !== null;

    if (needsMore) animFrameRef.current = requestAnimationFrame(animate);
  }, [mouseX, calcTargetScales, calcPositions, currentScales, currentPositions]);

  useEffect(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = requestAnimationFrame(animate);
    return () => { if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current); };
  }, [animate]);

  /* ── Mouse handlers ── */
  const handleMouseMove = useCallback((e) => {
    const now = performance.now();
    if (now - lastMoveTime.current < 16) return;
    lastMoveTime.current = now;
    if (dockRef.current) {
      const rect    = dockRef.current.getBoundingClientRect();
      const padding = Math.max(8, baseIconSize * 0.14);
      setMouseX(e.clientX - rect.left - padding);
    }
  }, [baseIconSize]);

  const handleMouseLeave = useCallback(() => { setMouseX(null); setHoveredIndex(null); }, []);

  /* ── Click with bounce ── */
  const handleClick = (appId, index) => {
    const el = iconRefs.current[index];
    if (el) {
      const h = Math.max(-8, -baseIconSize * 0.15);
      el.style.transition = 'transform 0.15s ease-out';
      el.style.transform  = `translateY(${h}px)`;
      setTimeout(() => { el.style.transform = 'translateY(0)'; }, 150);
    }
    onAppClick(appId);
  };

  /* ── Width ── */
  const contentWidth = currentPositions.length > 0
    ? Math.max(...currentPositions.map((p, i) => p + (baseIconSize * currentScales[i]) / 2))
    : apps.length * (baseIconSize + baseSpacing) - baseSpacing;
  const padding = Math.max(8, baseIconSize * 0.14);

  const bgColor     = isDark ? 'rgba(10, 16, 32, 0.82)' : 'rgba(255, 255, 255, 0.85)';
  const borderColor = isDark ? 'rgba(255,255,255,0.10)'  : 'rgba(0,0,0,0.08)';
  const boxShadow   = isDark
    ? '0 8px 40px rgba(0,0,0,0.55), 0 2px 10px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.07), inset 0 -1px 0 rgba(0,0,0,0.2)'
    : '0 8px 40px rgba(0,0,0,0.12), 0 2px 10px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.95)';

  /* ── Tooltip position ── */
  const tooltipApp = hoveredIndex !== null ? apps[hoveredIndex] : null;
  const tooltipPos = hoveredIndex !== null ? (currentPositions[hoveredIndex] ?? 0) + padding : 0;

  return (
    <div style={{ position: 'relative' }}>

      {/* ── Tooltip flutuante acima da cápsula ── */}
      {tooltipApp && (
        <div
          className="pointer-events-none"
          style={{
            position: 'absolute',
            bottom: '100%',
            left: `${tooltipPos}px`,
            transform: 'translateX(-50%)',
            marginBottom: 12,
            zIndex: 200,
            opacity: 1,
            transition: 'opacity 0.15s ease',
          }}
        >
          <div
            className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl"
            style={{
              background:     isDark ? 'rgba(0,0,0,0.80)' : 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(16px)',
              border:         isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(0,0,0,0.08)',
              boxShadow:      isDark ? '0 4px 20px rgba(0,0,0,0.5)' : '0 4px 20px rgba(0,0,0,0.10)',
              minWidth: '80px',
              maxWidth: '200px',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              className="text-[11px] font-bold"
              style={{ color: isDark ? 'rgba(255,255,255,0.95)' : '#1e293b' }}
            >
              {tooltipApp.name}
            </span>
            {tooltipApp.hint && (
              <span
                className="text-[9px] font-medium text-center leading-tight"
                style={{
                  color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)',
                  whiteSpace: 'normal',
                  maxWidth: '180px',
                  textAlign: 'center',
                }}
              >
                {tooltipApp.hint}
              </span>
            )}
          </div>
        </div>
      )}

    <div
      ref={dockRef}
      className={`backdrop-blur-2xl ${className}`}
      style={{
        width: `${contentWidth + padding * 2}px`,
        background: bgColor,
        borderRadius: `${Math.max(16, baseIconSize * 0.44)}px`,
        border: `1px solid ${borderColor}`,
        boxShadow,
        padding: `${padding}px`,
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* ── Icons row ── */}
      <div className="relative" style={{ height: `${baseIconSize}px` }}>
        {apps.map((app, i) => {
          const scale      = currentScales[i] ?? 1;
          const pos        = currentPositions[i] ?? 0;
          const scaledSize = baseIconSize * scale;
          const isActive   = openApps.includes(app.id);
          const IconComp   = app.Icon;

          return (
            <div
              key={app.id}
              ref={(el) => { iconRefs.current[i] = el; }}
              className="absolute cursor-pointer flex flex-col items-center justify-end"
              onClick={() => handleClick(app.id, i)}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{
                left: `${pos - scaledSize / 2}px`,
                bottom: 0,
                width: `${scaledSize}px`,
                height: `${scaledSize}px`,
                transformOrigin: 'bottom center',
                zIndex: Math.round(scale * 10),
              }}
            >
              {/* App icon */}
              <div
                className="w-full h-full flex items-center justify-center relative"
                style={{
                  borderRadius: `${scaledSize * 0.225}px`,
                  background: `linear-gradient(145deg, ${app.from}, ${app.to})`,
                  boxShadow: isActive
                    ? `0 ${scaledSize * 0.04}px ${scaledSize * 0.22}px ${app.glow}, 0 0 0 1.5px ${app.from}60`
                    : `0 ${scaledSize * 0.03}px ${scaledSize * 0.12}px ${app.glow}`,
                  transition: 'box-shadow 0.2s ease',
                }}
              >
                <IconComp
                  size={scaledSize * 0.46}
                  strokeWidth={1.9}
                  color="rgba(255,255,255,0.95)"
                />

                {/* Notification badge */}
                {app.badge > 0 && (
                  <div
                    className="absolute flex items-center justify-center font-bold"
                    style={{
                      top: `${scaledSize * -0.08}px`,
                      right: `${scaledSize * -0.08}px`,
                      minWidth: `${Math.max(14, scaledSize * 0.28)}px`,
                      height: `${Math.max(14, scaledSize * 0.28)}px`,
                      borderRadius: `${Math.max(7, scaledSize * 0.14)}px`,
                      fontSize: `${Math.max(8, scaledSize * 0.16)}px`,
                      background: '#ff4466',
                      color: '#fff',
                      border: `${Math.max(1.5, scaledSize * 0.025)}px solid ${isDark ? 'rgba(10,16,32,0.82)' : 'rgba(255,255,255,0.85)'}`,
                      boxShadow: '0 0 6px rgba(255,68,102,0.5)',
                    }}
                  >
                    {app.badge > 9 ? '9+' : app.badge}
                  </div>
                )}
              </div>

              {/* Active dot */}
              {isActive && (
                <div
                  className="absolute"
                  style={{
                    bottom: `${Math.max(-4, -scaledSize * 0.07)}px`,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width:  `${Math.max(4, scaledSize * 0.08)}px`,
                    height: `${Math.max(4, scaledSize * 0.08)}px`,
                    borderRadius: '50%',
                    background: app.from,
                    boxShadow: `0 0 8px ${app.from}`,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
    </div>
  );
};

export default MacOSDock;
