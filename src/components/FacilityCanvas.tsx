import { useEffect, useRef } from 'react';
import {
  CORE_PAD_P1,
  CORE_PAD_P2,
  GATE_CORE_CHAMBER,
  GATE_FACILITY_ENTRANCE,
  PATROL_DRONES,
  PORTAL_ZONE,
  Rect,
  SECURITY_LASERS,
  STATIC_WALLS,
  WORLD_HEIGHT,
  WORLD_PROPS,
  WORLD_WIDTH,
  WorldProp,
} from '../data/worldMap';

export interface FacilityProgressState {
  gateOpen: boolean;
  inspectedProps: string[];
  lockerUnlocked: boolean;
  lasersDisabledUntil: number;
  voiceUnlocked: boolean;
  portalOpen: boolean;
  lockdownActive: boolean;
  isModalOpen: boolean;
  followMode: boolean;
  activeClickTarget: 'P1' | 'P2';
  resetNonce: number;
}

interface FacilityCanvasProps {
  progress: FacilityProgressState;
  onInteractProp: (prop: WorldProp, actor: 'P1' | 'P2') => void;
  onHazardHit: (actor: 'P1' | 'P2', hazard: 'laser' | 'drone') => void;
  onPadStatusChange: (p1OnPad: boolean, p2OnPad: boolean) => void;
  onEnterPortal: () => void;
  onDisableFollowMode: () => void;
  onNearbyPropChange: (nearby: { prop: WorldProp; actor: 'P1' | 'P2' } | null) => void;
  onDashTriggered?: () => void;
}

interface PlayerEntity {
  x: number;
  y: number;
  facingX: number;
  facingY: number;
  walkCycle: number;
  isMoving: boolean;
  targetX: number | null;
  targetY: number | null;
  invulnUntil: number;
  dashUntil: number;
  dashCooldownUntil: number;
}

interface DroneRuntime {
  x: number;
  y: number;
  waypointIdx: number;
  angle: number;
  visionRange: number;
  visionHalfAngle: number;
  speed: number;
}

interface TrailParticle {
  x: number;
  y: number;
  life: number;
  color: string;
}

const PLAYER_RADIUS = 16;
const PLAYER_SPEED = 240;
const DASH_MULTIPLIER = 2.45;
const DASH_DURATION_MS = 180;
const DASH_COOLDOWN_MS = 2200;
const VIEW_W = 960;
const VIEW_H = 540;

function circleIntersectsRect(cx: number, cy: number, r: number, rect: Rect): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

function pointInRect(px: number, py: number, rect: Rect): boolean {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

function isLaserActive(
  phaseOffset: number,
  nowSec: number,
  disabledUntil: number,
  isMasterBeam?: boolean
): boolean {
  if (Date.now() < disabledUntil) return false;
  if (isMasterBeam) return true; // Solid until hacked!
  const cycle = (nowSec + phaseOffset) % 1.9;
  return cycle < 1.15;
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function FacilityCanvas({
  progress,
  onInteractProp,
  onHazardHit,
  onPadStatusChange,
  onEnterPortal,
  onDisableFollowMode,
  onNearbyPropChange,
  onDashTriggered,
}: FacilityCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const callbacksRef = useRef({
    onInteractProp,
    onHazardHit,
    onPadStatusChange,
    onEnterPortal,
    onDisableFollowMode,
    onNearbyPropChange,
    onDashTriggered,
  });
  callbacksRef.current = {
    onInteractProp,
    onHazardHit,
    onPadStatusChange,
    onEnterPortal,
    onDisableFollowMode,
    onNearbyPropChange,
    onDashTriggered,
  };

  const p1Ref = useRef<PlayerEntity>({
    x: 590,
    y: 675,
    facingX: 0,
    facingY: -1,
    walkCycle: 0,
    isMoving: false,
    targetX: null,
    targetY: null,
    invulnUntil: 0,
    dashUntil: 0,
    dashCooldownUntil: 0,
  });

  const p2Ref = useRef<PlayerEntity>({
    x: 685,
    y: 675,
    facingX: 0,
    facingY: -1,
    walkCycle: 0,
    isMoving: false,
    targetX: null,
    targetY: null,
    invulnUntil: 0,
    dashUntil: 0,
    dashCooldownUntil: 0,
  });

  const dronesRef = useRef<DroneRuntime[]>(
    PATROL_DRONES.map((d) => ({
      x: d.waypoints[0].x,
      y: d.waypoints[0].y,
      waypointIdx: 1,
      angle: 0,
      visionRange: d.visionRange,
      visionHalfAngle: d.visionHalfAngle,
      speed: d.speed,
    }))
  );

  const particlesRef = useRef<TrailParticle[]>([]);
  const cameraRef = useRef({ x: 160, y: 260 });
  const shakeUntilRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const padStateRef = useRef({ p1: false, p2: false });
  const portalEnteredRef = useRef(false);
  const lastNearbyIdRef = useRef<string | null>(null);

  useEffect(() => {
    p1Ref.current = {
      x: 590,
      y: 675,
      facingX: 0,
      facingY: -1,
      walkCycle: 0,
      isMoving: false,
      targetX: null,
      targetY: null,
      invulnUntil: 0,
      dashUntil: 0,
      dashCooldownUntil: 0,
    };
    p2Ref.current = {
      x: 685,
      y: 675,
      facingX: 0,
      facingY: -1,
      walkCycle: 0,
      isMoving: false,
      targetX: null,
      targetY: null,
      invulnUntil: 0,
      dashUntil: 0,
      dashCooldownUntil: 0,
    };
    dronesRef.current = PATROL_DRONES.map((d) => ({
      x: d.waypoints[0].x,
      y: d.waypoints[0].y,
      waypointIdx: 1,
      angle: 0,
      visionRange: d.visionRange,
      visionHalfAngle: d.visionHalfAngle,
      speed: d.speed,
    }));
    particlesRef.current = [];
    portalEnteredRef.current = false;
    padStateRef.current = { p1: false, p2: false };
  }, [progress.resetNonce]);

  const findNearestPropFor = (entity: PlayerEntity, role: 'P1' | 'P2'): WorldProp | null => {
    let best: WorldProp | null = null;
    let bestDist = Infinity;

    for (const prop of WORLD_PROPS) {
      if (prop.allowedRole && prop.allowedRole !== 'ANY' && prop.allowedRole !== role) {
        if (!progressRef.current.followMode) continue;
      }
      const cx = prop.x + prop.w / 2;
      const cy = prop.y + prop.h / 2;
      const dist = Math.hypot(entity.x - cx, entity.y - cy);
      if (dist <= prop.interactRadius && dist < bestDist) {
        best = prop;
        bestDist = dist;
      }
    }
    return best;
  };

  useEffect(() => {
    const triggerDash = (entity: PlayerEntity) => {
      const now = Date.now();
      if (now < entity.dashCooldownUntil) return;
      entity.dashUntil = now + DASH_DURATION_MS;
      entity.dashCooldownUntil = now + DASH_COOLDOWN_MS;
      callbacksRef.current.onDashTriggered?.();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (
        ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key) &&
        !progressRef.current.isModalOpen
      ) {
        e.preventDefault();
      }

      if (progressRef.current.isModalOpen) return;

      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        if (progressRef.current.followMode) {
          callbacksRef.current.onDisableFollowMode();
        }
        p2Ref.current.targetX = null;
        p2Ref.current.targetY = null;
      }

      if (['w', 'a', 's', 'd'].includes(key)) {
        p1Ref.current.targetX = null;
        p1Ref.current.targetY = null;
      }

      // Dash Controls: Left Shift (or Q) for P1, Right Shift or '/' for P2
      if ((e.code === 'ShiftLeft' || key === 'q') && !e.repeat) {
        triggerDash(p1Ref.current);
      }
      if ((e.code === 'ShiftRight' || key === '/') && !e.repeat) {
        triggerDash(p2Ref.current);
      }

      keysRef.current.add(key);

      if (key === 'e') {
        const nearP1 = findNearestPropFor(p1Ref.current, 'P1');
        if (nearP1) {
          e.preventDefault();
          callbacksRef.current.onInteractProp(nearP1, 'P1');
          return;
        }
        if (progressRef.current.followMode) {
          const nearP2 = findNearestPropFor(p2Ref.current, 'P2');
          if (nearP2) {
            e.preventDefault();
            callbacksRef.current.onInteractProp(nearP2, 'P2');
          }
        }
      }

      if (key === 'enter' || key === ' ') {
        const nearP2 = findNearestPropFor(p2Ref.current, 'P2');
        if (nearP2) {
          e.preventDefault();
          callbacksRef.current.onInteractProp(nearP2, 'P2');
          return;
        }
        const nearP1 = findNearestPropFor(p1Ref.current, 'P1');
        if (nearP1) {
          e.preventDefault();
          callbacksRef.current.onInteractProp(nearP1, 'P1');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const getSolidWalls = (): Rect[] => {
      const walls = [...STATIC_WALLS];
      if (!progressRef.current.gateOpen) walls.push(GATE_FACILITY_ENTRANCE);
      if (!progressRef.current.voiceUnlocked) walls.push(GATE_CORE_CHAMBER);
      return walls;
    };

    const moveEntity = (entity: PlayerEntity, dx: number, dy: number, walls: Rect[]) => {
      if (dx === 0 && dy === 0) {
        entity.isMoving = false;
        return;
      }

      entity.isMoving = true;
      const len = Math.hypot(dx, dy);
      entity.facingX = dx / len;
      entity.facingY = dy / len;
      entity.walkCycle += 0.25;

      const nextX = entity.x + dx;
      let blockedX = false;
      for (const w of walls) {
        if (circleIntersectsRect(nextX, entity.y, PLAYER_RADIUS, w)) {
          blockedX = true;
          break;
        }
      }
      if (!blockedX) entity.x = nextX;

      const nextY = entity.y + dy;
      let blockedY = false;
      for (const w of walls) {
        if (circleIntersectsRect(entity.x, nextY, PLAYER_RADIUS, w)) {
          blockedY = true;
          break;
        }
      }
      if (!blockedY) entity.y = nextY;
    };

    const spawnBurst = (bx: number, by: number, color: string, count = 10) => {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 6 + Math.random() * 14;
        particlesRef.current.push({
          x: bx + Math.cos(ang) * dist,
          y: by + Math.sin(ang) * dist,
          life: 1.0,
          color,
        });
      }
    };

    const drawPineTree = (tx: number, ty: number, scale: number, nowSec: number) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 20, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(-5, 6, 10, 14);

      const tiers = [
        { y: 10, w: 24, h: 20, c: '#0F4C3A' },
        { y: -2, w: 19, h: 18, c: '#145E48' },
        { y: -14, w: 13, h: 16, c: '#1B7358' },
      ];
      for (const t of tiers) {
        ctx.fillStyle = t.c;
        ctx.beginPath();
        ctx.moveTo(0, t.y - t.h);
        ctx.lineTo(-t.w, t.y);
        ctx.lineTo(t.w, t.y);
        ctx.closePath();
        ctx.fill();
      }

      const ornaments = [
        { ox: -9, oy: 4, c: '#EF4444' },
        { ox: 10, oy: 5, c: '#FBBF24' },
        { ox: -5, oy: -8, c: '#38BDF8' },
        { ox: 6, oy: -7, c: '#EF4444' },
      ];
      for (const o of ornaments) {
        ctx.fillStyle = o.c;
        ctx.beginPath();
        ctx.arc(o.ox, o.oy, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }

      const glow = 0.75 + Math.sin(nowSec * 4 + tx) * 0.25;
      ctx.fillStyle = `rgba(253, 224, 71, ${glow})`;
      ctx.beginPath();
      ctx.arc(0, -31, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawStreetLamp = (lx: number, ly: number, nowSec: number) => {
      const flicker = 0.92 + Math.sin(nowSec * 6 + lx) * 0.08;
      const grad = ctx.createRadialGradient(lx, ly - 16, 4, lx, ly - 16, 78);
      grad.addColorStop(0, `rgba(251, 191, 36, ${0.32 * flicker})`);
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly - 16, 78, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.fillRect(lx - 3, ly - 24, 6, 34);
      ctx.fillRect(lx - 7, ly + 8, 14, 5);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(lx - 6, ly - 32, 12, 10);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lx - 6, ly - 32, 12, 10);
    };

    const drawCandyPost = (px: number, py: number) => {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(px - 5, py - 18, 10, 28);
      ctx.fillStyle = '#DC2626';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(px - 5, py - 16 + i * 7, 10, 3);
      }
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 5, py - 18, 10, 28);
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const nowEpoch = Date.now();
      const state = progressRef.current;
      const keys = keysRef.current;
      const walls = getSolidWalls();

      if (!state.isModalOpen) {
        // Player 1 movement + dash
        const p1Speed = nowEpoch < p1Ref.current.dashUntil ? PLAYER_SPEED * DASH_MULTIPLIER : PLAYER_SPEED;
        if (nowEpoch < p1Ref.current.dashUntil) {
          particlesRef.current.push({ x: p1Ref.current.x, y: p1Ref.current.y, life: 0.9, color: '#FDE68A' });
        }

        let p1dx = 0;
        let p1dy = 0;
        if (keys.has('w')) p1dy -= 1;
        if (keys.has('s')) p1dy += 1;
        if (keys.has('a')) p1dx -= 1;
        if (keys.has('d')) p1dx += 1;

        if (p1dx !== 0 || p1dy !== 0) {
          const mag = Math.hypot(p1dx, p1dy);
          moveEntity(p1Ref.current, (p1dx / mag) * p1Speed * dt, (p1dy / mag) * p1Speed * dt, walls);
        } else if (p1Ref.current.targetX !== null && p1Ref.current.targetY !== null) {
          const tx = p1Ref.current.targetX - p1Ref.current.x;
          const ty = p1Ref.current.targetY - p1Ref.current.y;
          const dist = Math.hypot(tx, ty);
          if (dist < 6) {
            p1Ref.current.targetX = null;
            p1Ref.current.targetY = null;
            p1Ref.current.isMoving = false;
          } else {
            moveEntity(p1Ref.current, (tx / dist) * p1Speed * dt, (ty / dist) * p1Speed * dt, walls);
          }
        } else {
          p1Ref.current.isMoving = false;
        }

        // Player 2 movement + dash
        const p2Speed = nowEpoch < p2Ref.current.dashUntil ? PLAYER_SPEED * DASH_MULTIPLIER : PLAYER_SPEED;
        if (nowEpoch < p2Ref.current.dashUntil) {
          particlesRef.current.push({ x: p2Ref.current.x, y: p2Ref.current.y, life: 0.9, color: '#6EE7B7' });
        }

        let p2dx = 0;
        let p2dy = 0;
        if (keys.has('arrowup')) p2dy -= 1;
        if (keys.has('arrowdown')) p2dy += 1;
        if (keys.has('arrowleft')) p2dx -= 1;
        if (keys.has('arrowright')) p2dx += 1;

        if (p2dx !== 0 || p2dy !== 0) {
          const mag = Math.hypot(p2dx, p2dy);
          moveEntity(p2Ref.current, (p2dx / mag) * p2Speed * dt, (p2dy / mag) * p2Speed * dt, walls);
        } else if (p2Ref.current.targetX !== null && p2Ref.current.targetY !== null) {
          const tx = p2Ref.current.targetX - p2Ref.current.x;
          const ty = p2Ref.current.targetY - p2Ref.current.y;
          const dist = Math.hypot(tx, ty);
          if (dist < 6) {
            p2Ref.current.targetX = null;
            p2Ref.current.targetY = null;
            p2Ref.current.isMoving = false;
          } else {
            moveEntity(p2Ref.current, (tx / dist) * p2Speed * dt, (ty / dist) * p2Speed * dt, walls);
          }
        } else if (state.followMode) {
          const p1InCore = p1Ref.current.y < 160;
          const targetFollowX =
            p1InCore && !state.portalOpen ? CORE_PAD_P2.x + CORE_PAD_P2.w / 2 : p1Ref.current.x + 48;
          const targetFollowY =
            p1InCore && !state.portalOpen ? CORE_PAD_P2.y + CORE_PAD_P2.h / 2 : p1Ref.current.y + 8;
          const fx = targetFollowX - p2Ref.current.x;
          const fy = targetFollowY - p2Ref.current.y;
          const fDist = Math.hypot(fx, fy);
          if (fDist > 10) {
            const followSpeed = PLAYER_SPEED * 0.96;
            moveEntity(p2Ref.current, (fx / fDist) * followSpeed * dt, (fy / fDist) * followSpeed * dt, walls);
          } else {
            p2Ref.current.isMoving = false;
          }
        } else {
          p2Ref.current.isMoving = false;
        }

        // Update Patrol Drones
        dronesRef.current.forEach((drone, idx) => {
          const cfg = PATROL_DRONES[idx];
          const wp = cfg.waypoints[drone.waypointIdx];
          const dx = wp.x - drone.x;
          const dy = wp.y - drone.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 4) {
            drone.waypointIdx = (drone.waypointIdx + 1) % cfg.waypoints.length;
          } else {
            const targetAngle = Math.atan2(dy, dx);
            const diff = normalizeAngle(targetAngle - drone.angle);
            drone.angle += diff * 0.15;
            drone.x += (dx / dist) * drone.speed * dt;
            drone.y += (dy / dist) * drone.speed * dt;
          }

          // Check Drone Vision Cone & Proximity Detection
          const checkDroneSpot = (entity: PlayerEntity, role: 'P1' | 'P2') => {
            if (state.followMode && role === 'P2') return; // Solo follow grace
            if (now < entity.invulnUntil) return;
            const pdx = entity.x - drone.x;
            const pdy = entity.y - drone.y;
            const pDist = Math.hypot(pdx, pdy);

            const inContact = pDist < 26;
            const angleToPlayer = Math.atan2(pdy, pdx);
            const angleDiff = Math.abs(normalizeAngle(angleToPlayer - drone.angle));
            const inCone = pDist <= drone.visionRange && angleDiff <= drone.visionHalfAngle;

            if (inContact || inCone) {
              entity.invulnUntil = now + 2000;
              shakeUntilRef.current = now + 240;
              // Knock player gently back away from drone
              if (pDist > 1) {
                moveEntity(entity, (pdx / pDist) * 44, (pdy / pDist) * 44, walls);
              }
              entity.targetX = null;
              spawnBurst(entity.x, entity.y, '#EF4444', 12);
              callbacksRef.current.onHazardHit(role, 'drone');
            }
          };

          checkDroneSpot(p1Ref.current, 'P1');
          checkDroneSpot(p2Ref.current, 'P2');
        });

        // Security Laser Collisions
        const nowSec = now / 1000;
        for (const laser of SECURITY_LASERS) {
          if (!isLaserActive(laser.phaseOffset, nowSec, state.lasersDisabledUntil, laser.isMasterBeam)) {
            continue;
          }
          const laserRect: Rect = { x: laser.x1 - 5, y: laser.y1, w: 10, h: laser.y2 - laser.y1 };

          if (
            now > p1Ref.current.invulnUntil &&
            circleIntersectsRect(p1Ref.current.x, p1Ref.current.y, PLAYER_RADIUS - 3, laserRect)
          ) {
            p1Ref.current.invulnUntil = now + 1800;
            shakeUntilRef.current = now + 240;
            p1Ref.current.x = Math.max(630, p1Ref.current.x - 56);
            p1Ref.current.targetX = null;
            spawnBurst(p1Ref.current.x, p1Ref.current.y, '#F87171', 12);
            callbacksRef.current.onHazardHit('P1', 'laser');
          }
          if (
            !state.followMode &&
            now > p2Ref.current.invulnUntil &&
            circleIntersectsRect(p2Ref.current.x, p2Ref.current.y, PLAYER_RADIUS - 3, laserRect)
          ) {
            p2Ref.current.invulnUntil = now + 1800;
            shakeUntilRef.current = now + 240;
            p2Ref.current.x = Math.max(630, p2Ref.current.x - 56);
            p2Ref.current.targetX = null;
            spawnBurst(p2Ref.current.x, p2Ref.current.y, '#F87171', 12);
            callbacksRef.current.onHazardHit('P2', 'laser');
          }
        }

        const p1On = pointInRect(p1Ref.current.x, p1Ref.current.y, CORE_PAD_P1);
        const p2On = pointInRect(p2Ref.current.x, p2Ref.current.y, CORE_PAD_P2);
        if (p1On !== padStateRef.current.p1 || p2On !== padStateRef.current.p2) {
          padStateRef.current = { p1: p1On, p2: p2On };
          callbacksRef.current.onPadStatusChange(p1On, p2On);
        }

        if (state.portalOpen && !portalEnteredRef.current) {
          const p1InPortal = pointInRect(p1Ref.current.x, p1Ref.current.y, PORTAL_ZONE);
          const p2InPortal = pointInRect(p2Ref.current.x, p2Ref.current.y, PORTAL_ZONE);
          if (p1InPortal || p2InPortal) {
            portalEnteredRef.current = true;
            callbacksRef.current.onEnterPortal();
          }
        }

        const nearP1 = findNearestPropFor(p1Ref.current, 'P1');
        const nearP2 = findNearestPropFor(p2Ref.current, 'P2');
        const chosenNearby = nearP1
          ? { prop: nearP1, actor: 'P1' as const }
          : nearP2
          ? { prop: nearP2, actor: 'P2' as const }
          : null;
        const nearbyKey = chosenNearby ? `${chosenNearby.actor}:${chosenNearby.prop.id}` : null;
        if (nearbyKey !== lastNearbyIdRef.current) {
          lastNearbyIdRef.current = nearbyKey;
          callbacksRef.current.onNearbyPropChange(chosenNearby);
        }
      }

      // Decay particles
      particlesRef.current = particlesRef.current
        .map((p) => ({ ...p, life: p.life - 0.06 }))
        .filter((p) => p.life > 0);

      const focusX = state.followMode
        ? p1Ref.current.x
        : (p1Ref.current.x + p2Ref.current.x) / 2;
      const focusY = state.followMode
        ? p1Ref.current.y
        : (p1Ref.current.y + p2Ref.current.y) / 2;

      const targetCamX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_W, focusX - VIEW_W / 2));
      const targetCamY = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_H, focusY - VIEW_H / 2));
      cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.14;
      cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.14;

      const shakeX = now < shakeUntilRef.current ? (Math.random() - 0.5) * 10 : 0;
      const shakeY = now < shakeUntilRef.current ? (Math.random() - 0.5) * 10 : 0;
      const nowSec = now / 1000;

      // RENDER WORLD
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      ctx.save();
      ctx.translate(
        -Math.round(cameraRef.current.x + shakeX),
        -Math.round(cameraRef.current.y + shakeY)
      );

      // 1. FLOORS
      ctx.fillStyle = '#152B30';
      ctx.fillRect(0, 548, WORLD_WIDTH, WORLD_HEIGHT - 548);
      ctx.strokeStyle = 'rgba(207, 224, 220, 0.08)';
      ctx.lineWidth = 1;
      for (let py = 560; py < WORLD_HEIGHT - 24; py += 28) {
        const rowOffset = ((py / 28) % 2) * 24;
        for (let px = 24 + rowOffset; px < WORLD_WIDTH - 24; px += 48) {
          ctx.strokeRect(px, py, 44, 24);
        }
      }
      ctx.fillStyle = 'rgba(232, 244, 248, 0.16)';
      ctx.beginPath();
      ctx.ellipse(200, 665, 130, 46, 0, 0, Math.PI * 2);
      ctx.ellipse(980, 685, 145, 52, 0, 0, Math.PI * 2);
      ctx.ellipse(640, 748, 210, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2B4246';
      ctx.fillRect(560, 560, 160, 220);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.strokeRect(564, 560, 152, 220);

      // West Wing Lounge
      ctx.fillStyle = '#241B15';
      ctx.fillRect(24, 184, 556, 352);
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.1)';
      for (let wy = 196; wy < 536; wy += 24) {
        ctx.beginPath();
        ctx.moveTo(24, wy);
        ctx.lineTo(580, wy);
        ctx.stroke();
      }
      ctx.fillStyle = '#5B1B1D';
      ctx.fillRect(104, 266, 332, 198);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 3;
      ctx.strokeRect(114, 276, 312, 178);

      // East Wing Security Corridor
      ctx.fillStyle = '#0F1C22';
      ctx.fillRect(604, 184, 652, 352);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
      ctx.lineWidth = 1;
      for (let gx = 620; gx < 1250; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 184);
        ctx.lineTo(gx, 536);
        ctx.stroke();
      }
      for (let gy = 200; gy < 536; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(604, gy);
        ctx.lineTo(1256, gy);
        ctx.stroke();
      }
      for (const laser of SECURITY_LASERS) {
        ctx.fillStyle = laser.isMasterBeam ? 'rgba(239, 68, 68, 0.14)' : 'rgba(245, 158, 11, 0.12)';
        ctx.fillRect(laser.x1 - 12, 184, 24, 352);
      }

      // North Core Chamber
      ctx.fillStyle = '#0D231E';
      ctx.fillRect(24, 24, 1232, 136);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(640, 94, 115, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(245, 242, 235, 0.42)';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('SNOWY TOWN SQUARE · FACILITY GATE', 44, 774);
      ctx.fillText('TRAITOR ELF’S LOUNGE & LOCKER (WATCH FOR DRONE!)', 44, 204);
      ctx.fillText('LASER SECURITY CORRIDOR (HACK TERMINAL TO CUT MASTER BEAM)', 624, 204);
      ctx.fillText('CHRONOSPHERE TIME CHAMBER', 44, 46);

      drawPineTree(110, 620, 1.05, nowSec);
      drawPineTree(240, 695, 0.9, nowSec);
      drawPineTree(1040, 635, 1.0, nowSec);
      drawPineTree(1170, 705, 1.15, nowSec);
      drawStreetLamp(380, 588, nowSec);
      drawStreetLamp(890, 588, nowSec);
      drawCandyPost(545, 578);
      drawCandyPost(735, 578);

      // 2. Co-op Floor Pads
      const p1OnPad = padStateRef.current.p1;
      const p2OnPad = padStateRef.current.p2;
      const drawPad = (pad: Rect, active: boolean, mainColor: string, bgOn: string, bgOff: string, label: string, textColor: string) => {
        ctx.fillStyle = active ? bgOn : bgOff;
        ctx.fillRect(pad.x, pad.y, pad.w, pad.h);
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = active ? 3 : 2;
        ctx.strokeRect(pad.x, pad.y, pad.w, pad.h);
        ctx.fillStyle = textColor;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(label, pad.x + 13, pad.y + 38);
      };
      drawPad(CORE_PAD_P1, p1OnPad, '#F59E0B', 'rgba(245, 158, 11, 0.42)', 'rgba(245, 158, 11, 0.14)', 'P1 PAD', '#FDE68A');
      drawPad(CORE_PAD_P2, p2OnPad, '#10B981', 'rgba(16, 185, 129, 0.42)', 'rgba(16, 185, 129, 0.14)', 'P2 PAD', '#A7F3D0');

      // 3. Walls & Gates
      for (const wall of STATIC_WALLS) {
        ctx.fillStyle = '#142421';
        ctx.fillRect(wall.x, wall.y + 4, wall.w, wall.h);
        ctx.fillStyle = '#294540';
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
        ctx.fillStyle = '#3B5E58';
        ctx.fillRect(wall.x, wall.y, wall.w, 4);
      }

      if (!state.gateOpen) {
        ctx.fillStyle = '#991B1B';
        ctx.fillRect(GATE_FACILITY_ENTRANCE.x, GATE_FACILITY_ENTRANCE.y, GATE_FACILITY_ENTRANCE.w, GATE_FACILITY_ENTRANCE.h);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.strokeRect(GATE_FACILITY_ENTRANCE.x, GATE_FACILITY_ENTRANCE.y, GATE_FACILITY_ENTRANCE.w, GATE_FACILITY_ENTRANCE.h);
        ctx.fillStyle = '#FEF3C7';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText('LOCKED GATE', GATE_FACILITY_ENTRANCE.x + 38, GATE_FACILITY_ENTRANCE.y + 16);
      } else {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
        ctx.fillRect(GATE_FACILITY_ENTRANCE.x, GATE_FACILITY_ENTRANCE.y + 8, GATE_FACILITY_ENTRANCE.w, 8);
      }

      if (!state.voiceUnlocked) {
        ctx.fillStyle = '#991B1B';
        ctx.fillRect(GATE_CORE_CHAMBER.x, GATE_CORE_CHAMBER.y, GATE_CORE_CHAMBER.w, GATE_CORE_CHAMBER.h);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.strokeRect(GATE_CORE_CHAMBER.x, GATE_CORE_CHAMBER.y, GATE_CORE_CHAMBER.w, GATE_CORE_CHAMBER.h);
        ctx.fillStyle = '#FEF3C7';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText('CORE SEALED', GATE_CORE_CHAMBER.x + 38, GATE_CORE_CHAMBER.y + 16);
      } else {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
        ctx.fillRect(GATE_CORE_CHAMBER.x, GATE_CORE_CHAMBER.y + 8, GATE_CORE_CHAMBER.w, 8);
      }

      // 4. Security Lasers
      for (const laser of SECURITY_LASERS) {
        const active = isLaserActive(laser.phaseOffset, nowSec, state.lasersDisabledUntil, laser.isMasterBeam);
        ctx.fillStyle = '#334155';
        ctx.fillRect(laser.x1 - 10, laser.y1 - 4, 20, 10);
        ctx.fillRect(laser.x2 - 10, laser.y2 - 6, 20, 10);
        ctx.fillStyle = active ? '#EF4444' : '#64748B';
        ctx.fillRect(laser.x1 - 4, laser.y1 + 4, 8, 4);
        ctx.fillRect(laser.x2 - 4, laser.y2 - 8, 8, 4);

        if (active) {
          const pulseAlpha = 0.4 + Math.sin(nowSec * 12 + laser.phaseOffset) * 0.15;
          ctx.strokeStyle = `rgba(239, 68, 68, ${pulseAlpha})`;
          ctx.lineWidth = laser.isMasterBeam ? 16 : 11;
          ctx.beginPath();
          ctx.moveTo(laser.x1, laser.y1);
          ctx.lineTo(laser.x2, laser.y2);
          ctx.stroke();

          ctx.strokeStyle = laser.isMasterBeam ? '#FFFFFF' : '#FCA5A5';
          ctx.lineWidth = laser.isMasterBeam ? 4 : 2.5;
          ctx.beginPath();
          ctx.moveTo(laser.x1, laser.y1);
          ctx.lineTo(laser.x2, laser.y2);
          ctx.stroke();

          if (laser.isMasterBeam) {
            ctx.fillStyle = '#FCA5A5';
            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.fillText('MASTER BEAM', laser.x1 - 34, 360);
          }
        } else {
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
          ctx.setLineDash([6, 8]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(laser.x1, laser.y1);
          ctx.lineTo(laser.x2, laser.y2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 5. Patrol Drones + Spotlight Vision Cones
      for (const drone of dronesRef.current) {
        // Vision Cone
        const grad = ctx.createRadialGradient(drone.x, drone.y, 10, drone.x, drone.y, drone.visionRange);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
        grad.addColorStop(1, 'rgba(245, 158, 11, 0.04)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(drone.x, drone.y);
        ctx.arc(
          drone.x,
          drone.y,
          drone.visionRange,
          drone.angle - drone.visionHalfAngle,
          drone.angle + drone.visionHalfAngle
        );
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Drone Body
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(drone.x, drone.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Red Eye Scanner
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(
          drone.x + Math.cos(drone.angle) * 6,
          drone.y + Math.sin(drone.angle) * 6,
          4,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // 6. Props
      for (const prop of WORLD_PROPS) {
        const inspected = state.inspectedProps.includes(prop.id);

        if (prop.id === 'chrono-core') {
          const cx = prop.x + prop.w / 2;
          const cy = prop.y + prop.h / 2;
          if (state.portalOpen) {
            const pulse = 38 + Math.sin(nowSec * 5) * 4;
            const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, pulse + 18);
            grad.addColorStop(0, '#FEF9C3');
            grad.addColorStop(0.45, '#10B981');
            grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, pulse + 18, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, pulse - 4, nowSec * 2.5, nowSec * 2.5 + Math.PI * 1.5);
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
            ctx.fillText('WALK INTO PORTAL!', cx - 54, cy + 52);
          } else {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(nowSec * 0.5);
            ctx.strokeStyle = '#D97706';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 34, 0, Math.PI * 2);
            ctx.stroke();
            for (let g = 0; g < 8; g++) {
              const ang = (g / 8) * Math.PI * 2;
              ctx.fillStyle = '#FBBF24';
              ctx.fillRect(Math.cos(ang) * 34 - 3, Math.sin(ang) * 34 - 3, 6, 6);
            }
            ctx.restore();
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 20, nowSec, nowSec + Math.PI * 1.4);
            ctx.stroke();
            ctx.fillStyle = '#FDE68A';
            ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
            ctx.fillText('CHRONOSPHERE', cx - 44, cy + 48);
          }
          continue;
        }

        if (prop.id === 'gatekeeper') {
          const gx = prop.x + prop.w / 2;
          const gy = prop.y + prop.h / 2;
          const hover = Math.sin(nowSec * 3) * 3;
          ctx.fillStyle = state.gateOpen ? '#059669' : '#D97706';
          ctx.beginPath();
          ctx.arc(gx, gy + hover, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FEF3C7';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#0B1715';
          ctx.fillRect(gx - 10, gy - 5 + hover, 20, 7);
          ctx.fillStyle = state.gateOpen ? '#A7F3D0' : '#FDE68A';
          ctx.fillRect(gx - 7, gy - 3 + hover, 5, 3);
          ctx.fillRect(gx + 2, gy - 3 + hover, 5, 3);

          if (!state.gateOpen) {
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.arc(gx + 16, gy - 16 + hover, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
            ctx.fillText('!', gx + 14, gy - 12 + hover);
          }
          ctx.fillStyle = '#F5F2EB';
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('Gatekeeper Sentry', gx - 48, gy - 26 + hover);
          continue;
        }

        if (prop.id === 'ornament-shelf') {
          ctx.fillStyle = '#4A2C18';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = inspected ? '#34D399' : '#9A6338';
          ctx.lineWidth = 2;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(prop.x + 12, prop.y + 12, 22, 22);
          ctx.fillStyle = '#FBBF24';
          ctx.fillRect(prop.x + 21, prop.y + 12, 4, 22);
          ctx.fillStyle = '#10B981';
          ctx.fillRect(prop.x + 44, prop.y + 16, 20, 18);
          ctx.fillStyle = '#FDE68A';
          ctx.beginPath();
          ctx.arc(prop.x + 88, prop.y + 24, 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.id === 'eggnog-table') {
          ctx.fillStyle = '#5C3A21';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = inspected ? '#34D399' : '#A16E44';
          ctx.lineWidth = 2;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#DC2626';
          ctx.beginPath();
          ctx.arc(prop.x + 28, prop.y + 30, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF3C7';
          ctx.beginPath();
          ctx.arc(prop.x + 28, prop.y + 30, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath();
          ctx.arc(prop.x + 70, prop.y + 32, 12, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.id === 'sticky-monitor') {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = inspected ? '#34D399' : '#38BDF8';
          ctx.lineWidth = 2;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#0EA5E9';
          ctx.fillRect(prop.x + 14, prop.y + 10, prop.w - 28, 22);
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(prop.x + 10, prop.y + 36, 14, 12);
          ctx.fillStyle = '#F472B6';
          ctx.fillRect(prop.x + 30, prop.y + 36, 14, 12);
        } else if (prop.id === 'brass-locker') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = state.lockerUnlocked ? '#34D399' : '#F59E0B';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.arc(prop.x + prop.w / 2, prop.y + prop.h / 2, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = state.lockerUnlocked ? '#10B981' : '#EF4444';
          ctx.beginPath();
          ctx.arc(prop.x + prop.w - 10, prop.y + 10, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.id === 'laser-terminal') {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = nowEpoch < state.lasersDisabledUntil ? '#34D399' : '#10B981';
          ctx.lineWidth = 2;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#10B981';
          ctx.fillRect(prop.x + 10, prop.y + 10, prop.w - 20, 18);
          ctx.fillStyle = '#FBBF24';
          ctx.fillRect(prop.x + 14, prop.y + 34, 12, 8);
          ctx.fillRect(prop.x + 32, prop.y + 34, 12, 8);
        } else if (prop.id === 'voice-console') {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = state.voiceUnlocked ? '#34D399' : '#F59E0B';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          for (let b = 0; b < 5; b++) {
            const barH = 10 + Math.abs(Math.sin(nowSec * 5 + b)) * 22;
            ctx.fillStyle = state.voiceUnlocked ? '#34D399' : '#FBBF24';
            ctx.fillRect(prop.x + 14 + b * 10, prop.y + 48 - barH, 6, barH);
          }
        }

        ctx.fillStyle = '#F5F2EB';
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(prop.label, prop.x, prop.y - 7);
      }

      // 7. Particles (Dash frost & laser sparks)
      for (const p of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4 * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Players
      const drawCharacter = (entity: PlayerEntity, role: 'P1' | 'P2') => {
        const stride = entity.isMoving ? Math.sin(entity.walkCycle) * 5 : 0;
        const bob = entity.isMoving ? Math.abs(Math.sin(entity.walkCycle)) * -2.5 : 0;
        const blinking = now < entity.invulnUntil && Math.floor(now / 100) % 2 === 0;
        if (blinking) ctx.globalAlpha = 0.45;

        const isP1 = role === 'P1';
        const cx = entity.x;
        const cy = entity.y + bob;

        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(cx, entity.y + 16, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(cx - 6, cy + 12 + stride * 0.5, 4.5, 0, Math.PI * 2);
        ctx.arc(cx + 6, cy + 12 - stride * 0.5, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isP1 ? '#FDE68A' : '#A7F3D0';
        ctx.beginPath();
        ctx.arc(cx - 16, cy + 2 - stride * 0.6, 4, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy + 2 + stride * 0.6, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isP1 ? '#DC2626' : '#059669';
        ctx.beginPath();
        ctx.arc(cx, cy + 1, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isP1 ? '#FBBF24' : '#6EE7B7';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = isP1 ? '#F59E0B' : '#0F172A';
        ctx.beginPath();
        ctx.arc(cx, cy - 3, 10.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FDE2C8';
        ctx.beginPath();
        ctx.arc(cx, cy - 4, 8.5, 0, Math.PI * 2);
        ctx.fill();

        const ex = cx + entity.facingX * 3.5;
        const ey = cy - 4 + entity.facingY * 3.5;
        if (isP1) {
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(ex - 2.6, ey, 1.6, 0, Math.PI * 2);
          ctx.arc(ex + 2.6, ey, 1.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#B91C1C';
          ctx.beginPath();
          ctx.arc(cx, cy - 11, 7, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(cx + 5, cy - 15, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#FBBF24';
          ctx.fillRect(ex - 6, ey - 2, 12, 4);
          ctx.strokeStyle = '#6EE7B7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - 5, cy - 12);
          ctx.lineTo(cx - 8, cy - 19);
          ctx.stroke();
          ctx.fillStyle = '#34D399';
          ctx.beginPath();
          ctx.arc(cx - 8, cy - 19, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Dash Cooldown micro-bar under feet
        if (nowEpoch < entity.dashCooldownUntil) {
          const pct = Math.max(0, 1 - (entity.dashCooldownUntil - nowEpoch) / DASH_COOLDOWN_MS);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.fillRect(cx - 12, cy + 20, 24, 3);
          ctx.fillStyle = isP1 ? '#FBBF24' : '#34D399';
          ctx.fillRect(cx - 12, cy + 20, 24 * pct, 3);
        }

        ctx.fillStyle = isP1 ? '#FDE68A' : '#A7F3D0';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(role, cx - 7, cy - 23);
        ctx.globalAlpha = 1;
      };

      drawCharacter(p1Ref.current, 'P1');
      drawCharacter(p2Ref.current, 'P2');

      // 9. Floating Interaction Prompt
      const nearP1 = findNearestPropFor(p1Ref.current, 'P1');
      const nearP2 = findNearestPropFor(p2Ref.current, 'P2');
      const drawPrompt = (prop: WorldProp, keyHint: string) => {
        const px = prop.x + prop.w / 2;
        const py = prop.y - 26;
        ctx.fillStyle = 'rgba(11, 23, 21, 0.94)';
        ctx.fillRect(px - 66, py - 14, 132, 22);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px - 66, py - 14, 132, 22);
        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(keyHint, px - 56, py + 1);
      };

      if (nearP1) drawPrompt(nearP1, '[E] Interact (P1)');
      else if (nearP2) drawPrompt(nearP2, '[Enter] Interact (P2)');

      ctx.restore();

      // Emergency Lockdown Red Edge Vignette
      if (state.lockdownActive) {
        const alarmAlpha = 0.14 + Math.abs(Math.sin(nowSec * 5)) * 0.18;
        ctx.strokeStyle = `rgba(239, 68, 68, ${alarmAlpha})`;
        ctx.lineWidth = 16;
        ctx.strokeRect(0, 0, VIEW_W, VIEW_H);
      }

      animId = window.requestAnimationFrame(step);
    };

    animId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progressRef.current.isModalOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW_W / rect.width;
    const scaleY = VIEW_H / rect.height;
    const worldX = (e.clientX - rect.left) * scaleX + cameraRef.current.x;
    const worldY = (e.clientY - rect.top) * scaleY + cameraRef.current.y;

    for (const prop of WORLD_PROPS) {
      if (pointInRect(worldX, worldY, prop)) {
        const p1Dist = Math.hypot(
          p1Ref.current.x - (prop.x + prop.w / 2),
          p1Ref.current.y - (prop.y + prop.h / 2)
        );
        const p2Dist = Math.hypot(
          p2Ref.current.x - (prop.x + prop.w / 2),
          p2Ref.current.y - (prop.y + prop.h / 2)
        );
        if (
          p1Dist <= prop.interactRadius &&
          (prop.allowedRole !== 'P2' || progressRef.current.followMode)
        ) {
          callbacksRef.current.onInteractProp(prop, 'P1');
          return;
        }
        if (
          p2Dist <= prop.interactRadius &&
          (prop.allowedRole !== 'P1' || progressRef.current.followMode)
        ) {
          callbacksRef.current.onInteractProp(prop, 'P2');
          return;
        }
      }
    }

    const mover =
      progressRef.current.followMode || progressRef.current.activeClickTarget === 'P1'
        ? p1Ref.current
        : p2Ref.current;
    mover.targetX = worldX;
    mover.targetY = worldY;
  };

  return (
    <canvas
      ref={canvasRef}
      width={VIEW_W}
      height={VIEW_H}
      onClick={handleCanvasClick}
      className="w-full h-auto block rounded-xl border border-[#2B4B45] bg-[#0B1715] cursor-crosshair shadow-2xl"
    />
  );
}
