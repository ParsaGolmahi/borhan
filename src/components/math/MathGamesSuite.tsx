import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Flame,
  Gamepad2,
  Grid,
  Heart,
  Layers,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { MIDDLE_SCHOOL_GRADES, normalizeMiddleSchoolGrade } from '../../math/curriculumData';
import {
  ENGINE_LABELS,
  MATH_GAMES_CATALOG,
  generateGridHunt,
  generateLogicDefuserRound,
  generateMemoryDeck,
  generateSpeedRound,
  generateTargetPuzzle,
  generateVisualSniperRound,
  type GameEngineType,
  type GridHuntRound,
  type LogicDefuserRound,
  type MathGameMeta,
  type MemoryCard,
  type SpeedRound,
  type TargetBuilderRound,
  type VisualSniperRound,
} from '../../math/gamesCatalog';
import { PageHeader } from '../ui/Primitives';

const STORAGE_KEY = 'borhan_math_games_scores_v1';

interface SavedScores {
  [gameId: string]: { bestScore: number; plays: number };
}

function loadScores(): SavedScores {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveGameScore(gameId: string, score: number): SavedScores {
  const prev = loadScores();
  const cur = prev[gameId] || { bestScore: 0, plays: 0 };
  const next: SavedScores = {
    ...prev,
    [gameId]: { bestScore: Math.max(cur.bestScore, score), plays: cur.plays + 1 },
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
  return next;
}

// Lightweight synthesized sound effects via Web Audio API (respects mute)
function playSound(kind: 'ok' | 'bad' | 'win', muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    if (kind === 'ok') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'bad') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.19);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.09);
      osc.frequency.setValueAtTime(784, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    }
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 450);
  } catch {
    // ignore audio block
  }
}

const ACCENT_STYLES: Record<MathGameMeta['accent'], { badge: string; iconBg: string; border: string }> = {
  blue: {
    badge: 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300',
    iconBg: 'bg-blue-600 text-white',
    border: 'hover:border-blue-400 dark:hover:border-blue-500',
  },
  emerald: {
    badge: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300',
    iconBg: 'bg-emerald-600 text-white',
    border: 'hover:border-emerald-400 dark:hover:border-emerald-500',
  },
  amber: {
    badge: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300',
    iconBg: 'bg-amber-500 text-white',
    border: 'hover:border-amber-400 dark:hover:border-amber-500',
  },
  violet: {
    badge: 'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300',
    iconBg: 'bg-violet-600 text-white',
    border: 'hover:border-violet-400 dark:hover:border-violet-500',
  },
  rose: {
    badge: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300',
    iconBg: 'bg-rose-600 text-white',
    border: 'hover:border-rose-400 dark:hover:border-rose-500',
  },
  cyan: {
    badge: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300',
    iconBg: 'bg-cyan-600 text-white',
    border: 'hover:border-cyan-400 dark:hover:border-cyan-500',
  },
};

function EngineIcon({ engine, className = 'w-4 h-4' }: { engine: GameEngineType; className?: string }) {
  switch (engine) {
    case 'speed_arena':
      return <Zap className={className} />;
    case 'memory_match':
      return <Layers className={className} />;
    case 'grid_hunter':
      return <Grid className={className} />;
    case 'target_builder':
      return <Target className={className} />;
    case 'visual_sniper':
      return <Compass className={className} />;
    case 'logic_defuser':
      return <ShieldCheck className={className} />;
  }
}

export function MathGamesSuite({ studentGrade }: { studentGrade?: string }) {
  const defaultGrade = normalizeMiddleSchoolGrade(studentGrade) || 'همه';
  const [gradeFilter, setGradeFilter] = useState<string>(defaultGrade);
  const [engineFilter, setEngineFilter] = useState<string>('همه');
  const [search, setSearch] = useState('');
  const [muted, setMuted] = useState(false);
  const [scores, setScores] = useState<SavedScores>(() => loadScores());

  // State Machine: CATALOG -> TITLE -> PLAYING -> GAME_OVER
  const [selectedGame, setSelectedGame] = useState<MathGameMeta | null>(null);
  const [phase, setPhase] = useState<'catalog' | 'title' | 'playing' | 'gameover'>('catalog');

  // Shared Active Game HUD
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);

  // Engine-specific states
  const [speedRound, setSpeedRound] = useState<SpeedRound | null>(null);
  const [memoryCards, setMemoryCards] = useState<MemoryCard[]>([]);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const memoryLockRef = useRef(false);

  const [gridRound, setGridRound] = useState<GridHuntRound | null>(null);
  const [gridFound, setGridFound] = useState<string[]>([]);
  const [gridWrong, setGridWrong] = useState<string[]>([]);

  const [targetRound, setTargetRound] = useState<TargetBuilderRound | null>(null);
  const [selectedTiles, setSelectedTiles] = useState<string[]>([]);

  const [sniperRound, setSniperRound] = useState<VisualSniperRound | null>(null);
  const [laserAngle, setLaserAngle] = useState(45);
  const [rectW, setRectW] = useState(3);
  const [rectH, setRectH] = useState(2);
  const [sniperClicks, setSniperClicks] = useState<{ x: number; y: number; ok: boolean } | null>(null);

  const [defuserStage, setDefuserStage] = useState(1);
  const [defuserLives, setDefuserLives] = useState(3);
  const [defuserRound, setDefuserRound] = useState<LogicDefuserRound | null>(null);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MATH_GAMES_CATALOG.filter((g) => {
      if (gradeFilter !== 'همه' && g.gradeLevel !== gradeFilter) return false;
      if (engineFilter !== 'همه' && g.engine !== engineFilter) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.subtitle.toLowerCase().includes(q) &&
        !g.chapter.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [gradeFilter, engineFilter, search]);

  const totalXp = useMemo(
    () => Object.values(scores).reduce((sum, s) => sum + s.bestScore, 0),
    [scores]
  );
  const playedGamesCount = useMemo(
    () => Object.values(scores).filter((s) => s.plays > 0).length,
    [scores]
  );

  const finishCurrentGame = useCallback(
    (finalScore: number) => {
      if (!selectedGame) return;
      playSound('win', muted);
      setScores(saveGameScore(selectedGame.id, finalScore));
      setPhase('gameover');
    },
    [selectedGame, muted]
  );

  // Countdown timer for active playing phase
  useEffect(() => {
    if (phase !== 'playing') return;
    if (timeLeft <= 0) {
      finishCurrentGame(score);
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timeLeft, score, finishCurrentGame]);

  const startGame = (game: MathGameMeta) => {
    setSelectedGame(game);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setTimeLeft(game.durationSec);
    setFeedback(null);
    memoryLockRef.current = false;

    if (game.engine === 'speed_arena') {
      setSpeedRound(generateSpeedRound(game.id, 1));
    } else if (game.engine === 'memory_match') {
      setMemoryCards(generateMemoryDeck(game.id));
      setFlippedUids([]);
      setMatchedPairs([]);
      setMemoryMoves(0);
    } else if (game.engine === 'grid_hunter') {
      setGridRound(generateGridHunt(game.id));
      setGridFound([]);
      setGridWrong([]);
    } else if (game.engine === 'target_builder') {
      setTargetRound(generateTargetPuzzle(game.id));
      setSelectedTiles([]);
    } else if (game.engine === 'visual_sniper') {
      const r = generateVisualSniperRound(game.id);
      setSniperRound(r);
      setLaserAngle(45);
      setRectW(3);
      setRectH(2);
      setSniperClicks(null);
    } else if (game.engine === 'logic_defuser') {
      setDefuserStage(1);
      setDefuserLives(3);
      setDefuserRound(generateLogicDefuserRound(game.id, 1));
    }
    setPhase('playing');
  };

  const awardHit = (basePoints: number, msg: string) => {
    playSound('ok', muted);
    const nextStreak = streak + 1;
    const gained = basePoints + Math.min(40, (nextStreak - 1) * 5);
    const nextScore = score + gained;
    setScore(nextScore);
    setStreak(nextStreak);
    setBestStreak((b) => Math.max(b, nextStreak));
    setCorrectCount((c) => c + 1);
    setFeedback({ kind: 'ok', text: `${msg} (+${gained} امتیاز)` });
    return nextScore;
  };

  const registerMiss = (msg: string) => {
    playSound('bad', muted);
    setStreak(0);
    setFeedback({ kind: 'bad', text: msg });
  };

  // ==================== ENGINE HANDLERS ====================

  const handleSpeedPick = (idx: number) => {
    if (!selectedGame || !speedRound) return;
    if (idx === speedRound.correctIndex) {
      awardHit(20, 'آفرین! پاسخ کاملاً دقیق بود');
    } else {
      registerMiss(`پاسخ درست: ${speedRound.options[speedRound.correctIndex]}`);
    }
    setSpeedRound(generateSpeedRound(selectedGame.id, Math.min(5, Math.floor(correctCount / 3) + 1)));
  };

  const handleMemoryFlip = (card: MemoryCard) => {
    if (memoryLockRef.current) return;
    if (matchedPairs.includes(card.pairId) || flippedUids.includes(card.uid)) return;

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      memoryLockRef.current = true;
      setMemoryMoves((m) => m + 1);
      const [firstUid, secondUid] = nextFlipped;
      const c1 = memoryCards.find((c) => c.uid === firstUid);
      const c2 = memoryCards.find((c) => c.uid === secondUid);

      if (c1 && c2 && c1.pairId === c2.pairId) {
        const nextMatched = [...matchedPairs, c1.pairId];
        setMatchedPairs(nextMatched);
        const nextScore = awardHit(30, `جفت درست: ${c1.label} = ${c2.label}`);
        setTimeout(() => {
          setFlippedUids([]);
          memoryLockRef.current = false;
          if (nextMatched.length >= memoryCards.length / 2) {
            const timeBonus = timeLeft * 2;
            setScore(nextScore + timeBonus);
            finishCurrentGame(nextScore + timeBonus);
          }
        }, 420);
      } else {
        registerMiss('این دو کارت هم‌ارز نبودند — جای آن‌ها را به خاطر بسپار!');
        setTimeout(() => {
          setFlippedUids([]);
          memoryLockRef.current = false;
        }, 720);
      }
    }
  };

  const handleGridCellClick = (cellId: string, isTarget: boolean) => {
    if (!selectedGame || !gridRound) return;
    if (gridFound.includes(cellId) || gridWrong.includes(cellId)) return;

    if (isTarget) {
      const nextFound = [...gridFound, cellId];
      setGridFound(nextFound);
      const nextScore = awardHit(25, 'شکار دقیق!');
      if (nextFound.length >= gridRound.targetCount) {
        setTimeout(() => {
          setScore(nextScore + 40);
          setGridRound(generateGridHunt(selectedGame.id));
          setGridFound([]);
          setGridWrong([]);
          setFeedback({ kind: 'ok', text: 'مرحله پاک‌سازی شد! (+۴۰ پاداش مرحله جدید)' });
        }, 550);
      }
    } else {
      setGridWrong((prev) => [...prev, cellId]);
      registerMiss('این خانه جزو هدف‌ها نبود! دقت کن.');
    }
  };

  const handleTargetToggleTile = (tileId: string) => {
    setSelectedTiles((prev) =>
      prev.includes(tileId) ? prev.filter((x) => x !== tileId) : [...prev, tileId]
    );
  };

  const handleTargetSubmit = () => {
    if (!selectedGame || !targetRound) return;
    const sum = targetRound.tiles
      .filter((t) => selectedTiles.includes(t.id))
      .reduce((acc, t) => acc + t.value, 0);
    if (selectedTiles.length > 0 && Math.abs(sum - targetRound.targetValue) < 0.015) {
      awardHit(35, 'دقیقاً به عدد هدف رسیدی!');
      setTargetRound(generateTargetPuzzle(selectedGame.id));
      setSelectedTiles([]);
    } else {
      registerMiss(
        `مجموع فعلی شما ${Number(sum.toFixed(2))} است ولی هدف برابر ${targetRound.targetValue} می‌باشد.`
      );
    }
  };

  const handleSniperCoordClick = (x: number, y: number) => {
    if (!selectedGame || !sniperRound) return;
    if (sniperRound.mode === 'coord_point') {
      const ok = x === sniperRound.targetX && y === sniperRound.targetY;
      setSniperClicks({ x, y, ok });
      if (ok) {
        awardHit(30, `هدف (${x}, ${y}) شکار شد!`);
        setTimeout(() => {
          setSniperRound(generateVisualSniperRound(selectedGame.id));
          setSniperClicks(null);
        }, 500);
      } else {
        registerMiss(`شما روی (${x}, ${y}) کلیک کردید — دوباره نشانه بگیرید!`);
      }
    } else if (sniperRound.mode === 'slope_line') {
      const m = sniperRound.lineM ?? 1;
      const b = sniperRound.lineB ?? 0;
      const onLine = y === m * x + b && x !== 0;
      setSniperClicks({ x, y, ok: onLine });
      if (onLine) {
        awardHit(35, `نقطه (${x}, ${y}) دقیقاً روی خط قرار دارد!`);
        setTimeout(() => {
          setSniperRound(generateVisualSniperRound(selectedGame.id));
          setSniperClicks(null);
        }, 550);
      } else if (x === 0 && y === b) {
        registerMiss('نقطه‌ای غیر از عرض از مبدأ (x ≠ 0) انتخاب کنید!');
      } else {
        registerMiss(`برای x = ${x} باید y = ${m * x + b} باشد.`);
      }
    }
  };

  const handleLaserFire = () => {
    if (!selectedGame || !sniperRound || sniperRound.targetAngle === undefined) return;
    const diff = Math.abs(laserAngle - sniperRound.targetAngle);
    if (diff <= (sniperRound.toleranceDeg ?? 5)) {
      awardHit(35, `شلیک دقیق روی ${sniperRound.targetAngle}°!`);
      setSniperRound(generateVisualSniperRound(selectedGame.id));
    } else {
      registerMiss(`زاویه فعلی ${laserAngle}° بود (هدف: ${sniperRound.targetAngle}°). دوباره تنظیم کن!`);
    }
  };

  const handleAreaSubmit = () => {
    if (!selectedGame || !sniperRound || sniperRound.targetArea === undefined) return;
    const currentArea =
      sniperRound.areaShape === 'triangle' ? (rectW * rectH) / 2 : rectW * rectH;
    if (Math.abs(currentArea - sniperRound.targetArea) < 0.01) {
      awardHit(35, `مساحت دقیق ${sniperRound.targetArea} ساخته شد!`);
      setSniperRound(generateVisualSniperRound(selectedGame.id));
    } else {
      registerMiss(`مساحت فعلی ${currentArea} است؛ باید به ${sniperRound.targetArea} برسی.`);
    }
  };

  const handleDefuserPick = (idx: number) => {
    if (!selectedGame || !defuserRound) return;
    if (idx === defuserRound.correctIndex) {
      const nextScore = awardHit(40, `قفل مرحله ${defuserStage} باز شد!`);
      if (defuserStage >= 5) {
        const finalScore = nextScore + defuserLives * 25 + timeLeft;
        setScore(finalScore);
        finishCurrentGame(finalScore);
      } else {
        const nextStage = defuserStage + 1;
        setDefuserStage(nextStage);
        setDefuserRound(generateLogicDefuserRound(selectedGame.id, nextStage));
      }
    } else {
      const nextLives = defuserLives - 1;
      setDefuserLives(nextLives);
      registerMiss(`رمز اشتباه بود! پاسخ درست: ${defuserRound.options[defuserRound.correctIndex]}`);
      if (nextLives <= 0) {
        finishCurrentGame(score);
      }
    }
  };

  // ==================== CATALOG VIEW ====================
  if (phase === 'catalog' || !selectedGame) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="باشگاه بازی‌های ریاضی متوسطه اول"
          subtitle="۲۴ بازی آموزشی تعاملی و مرحله‌ای (۸ بازی برای هر پایه هفتم، هشتم و نهم) در ۶ سبک مختلف برای تسلط لذت‌بخش روی مفاهیم کتاب درسی."
          action={
            <div className="flex items-center gap-2">
              <div className="px-3.5 py-2 rounded-xl role-soft-box text-xs font-extrabold flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                <span className="tabular-nums">{totalXp} امتیاز کل</span>
              </div>
              <button
                type="button"
                aria-label={muted ? 'فعال کردن صدا' : 'بی‌صدا کردن'}
                onClick={() => setMuted((m) => !m)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          }
        />

        {/* Compact Summary + Grade & Engine Filters */}
        <div className="surface-card p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['همه', ...MIDDLE_SCHOOL_GRADES] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                    gradeFilter === g
                      ? 'role-nav-active'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                  }`}
                >
                  {g === 'همه' ? 'همه ۲۴ بازی' : g}
                </button>
              ))}
            </div>

            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              بازی‌های انجام‌شده: <strong className="text-slate-900 dark:text-white">{playedGamesCount} / ۲۴</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="relative sm:col-span-7">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو بر اساس نام بازی یا فصل کتاب..."
                className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70"
              />
            </div>
            <select
              aria-label="فیلتر سبک بازی"
              value={engineFilter}
              onChange={(e) => setEngineFilter(e.target.value)}
              className="sm:col-span-5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="همه">همه ۶ سبک بازی</option>
              {(Object.keys(ENGINE_LABELS) as GameEngineType[]).map((key) => (
                <option key={key} value={key}>
                  {ENGINE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 24-Game Interactive Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGames.map((game) => {
            const st = ACCENT_STYLES[game.accent];
            const best = scores[game.id]?.bestScore || 0;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => {
                  setSelectedGame(game);
                  setPhase('title');
                }}
                className={`surface-card p-5 text-right flex flex-col justify-between gap-4 transition-all cursor-pointer group ${st.border}`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${st.iconBg}`}>
                      <EngineIcon engine={game.engine} className="w-5 h-5" />
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {game.gradeLevel}
                      </span>
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${st.badge}`}>
                        {game.engineLabel}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {game.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-5">
                      {game.subtitle}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 truncate max-w-[60%]">
                    {game.chapter}
                  </span>
                  <span className="font-extrabold role-text inline-flex items-center gap-1 shrink-0">
                    {best > 0 ? (
                      <>
                        <Award className="w-3.5 h-3.5" />
                        <span>رکورد: {best}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>شروع بازی</span>
                      </>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== TITLE / BRIEFING SCREEN ====================
  if (phase === 'title') {
    const st = ACCENT_STYLES[selectedGame.accent];
    const best = scores[selectedGame.id]?.bestScore || 0;
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => setPhase('catalog')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به لیست ۲۴ بازی ریاضی</span>
        </button>

        <div className="surface-card p-6 sm:p-8 text-center space-y-6">
          <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${st.iconBg} shadow-md`}>
            <EngineIcon engine={selectedGame.engine} className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {selectedGame.gradeLevel}
              </span>
              <span className={`px-2.5 py-1 rounded-lg ${st.badge}`}>
                {selectedGame.engineLabel}
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-950 dark:text-white">
              {selectedGame.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-7">
              {selectedGame.howToPlay}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="text-slate-500">زمان بازی</div>
              <div className="font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                {selectedGame.durationSec} ثانیه
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="text-slate-500">بهترین رکورد</div>
              <div className="font-extrabold role-text mt-1 tabular-nums">{best} امتیاز</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="text-slate-500">فصل کتاب</div>
              <div className="font-extrabold text-slate-900 dark:text-white mt-1 truncate">
                {selectedGame.chapter.split(':')[0]}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => startGame(selectedGame)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-10 py-3.5 text-sm font-black role-btn-primary rounded-2xl cursor-pointer"
          >
            <Play className="w-5 h-5" />
            <span>شروع چالش</span>
          </button>
        </div>
      </div>
    );
  }

  // ==================== GAME OVER SCREEN ====================
  if (phase === 'gameover') {
    const best = scores[selectedGame.id]?.bestScore || score;
    const stars = score >= 180 ? 3 : score >= 90 ? 2 : 1;
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <div className="surface-card p-6 sm:p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500 text-white mx-auto flex items-center justify-center shadow-md">
            <Trophy className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold role-text">{selectedGame.title}</div>
            <h2 className="text-2xl font-black text-slate-950 dark:text-white">
              پایان مرحله — خسته نباشی!
            </h2>
            <div className="flex items-center justify-center gap-1 pt-1">
              {[1, 2, 3].map((n) => (
                <Sparkles
                  key={n}
                  className={`w-6 h-6 ${n <= stars ? 'text-amber-500' : 'text-slate-300 dark:text-slate-700'}`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
              <div className="text-slate-500">امتیاز این دور</div>
              <div className="text-2xl font-black text-slate-950 dark:text-white mt-1 tabular-nums">
                {score}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
              <div className="text-slate-500">بهترین رکورد</div>
              <div className="text-2xl font-black role-text mt-1 tabular-nums">{best}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80">
              <div className="text-slate-500">بیشترین کمبو</div>
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                ×{bestStreak}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startGame(selectedGame)}
              className="inline-flex items-center gap-2 px-7 py-3 text-sm font-extrabold role-btn-primary rounded-2xl cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>بازی مجدد</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('catalog')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-2xl cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>انتخاب بازی دیگر</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE PLAYING ARENA ====================
  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Compact Game HUD */}
      <div className="surface-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setPhase('catalog')}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer shrink-0"
            aria-label="خروج از بازی"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white truncate">
              {selectedGame.title}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {selectedGame.gradeLevel} · {selectedGame.engineLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {selectedGame.engine === 'logic_defuser' && (
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
              {[1, 2, 3].map((h) => (
                <Heart
                  key={h}
                  className={`w-4 h-4 ${h <= defuserLives ? 'fill-current' : 'opacity-25'}`}
                />
              ))}
            </div>
          )}

          <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-extrabold tabular-nums">
            <Flame className="w-3.5 h-3.5" />
            <span>×{streak}</span>
          </div>

          <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl role-soft-box text-xs font-extrabold tabular-nums">
            <Trophy className="w-3.5 h-3.5" />
            <span>{score}</span>
          </div>

          <div
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold font-mono math-ltr ${
              timeLeft <= 12
                ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 animate-pulse'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>{timeLeft}s</span>
          </div>

          <button
            type="button"
            aria-label={muted ? 'روشن کردن صدا' : 'بی‌صدا کردن'}
            onClick={() => setMuted((m) => !m)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
            feedback.kind === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* ==================== ENGINE 1: SPEED ARENA ==================== */}
      {selectedGame.engine === 'speed_arena' && speedRound && (
        <div className="surface-card p-6 sm:p-8 space-y-6 text-center">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{speedRound.prompt}</div>
          {speedRound.mathExpr && (
            <div className="py-5 px-4 rounded-2xl bg-slate-900 text-white text-2xl sm:text-3xl font-black math-ltr tracking-wide">
              {speedRound.mathExpr}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 max-w-xl mx-auto">
            {speedRound.options.map((opt, idx) => (
              <button
                key={`${opt}-${idx}`}
                type="button"
                onClick={() => handleSpeedPick(idx)}
                className="min-h-[56px] px-4 py-3.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-base sm:text-lg font-extrabold text-slate-900 dark:text-white math-ltr transition-all cursor-pointer active:scale-[0.98]"
              >
                {opt}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{speedRound.hint}</p>
        </div>
      )}

      {/* ==================== ENGINE 2: MEMORY MATCH ==================== */}
      {selectedGame.engine === 'memory_match' && (
        <div className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>جفت‌های پیداشده: {matchedPairs.length} از {memoryCards.length / 2}</span>
            <span>تعداد حرکت: {memoryMoves}</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {memoryCards.map((card) => {
              const isMatched = matchedPairs.includes(card.pairId);
              const isFlipped = isMatched || flippedUids.includes(card.uid);
              return (
                <button
                  key={card.uid}
                  type="button"
                  onClick={() => handleMemoryFlip(card)}
                  className={`min-h-[80px] sm:min-h-[92px] p-2.5 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer flex items-center justify-center text-center ${
                    isMatched
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                      : isFlipped
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 text-slate-400 hover:border-blue-400'
                  }`}
                >
                  <span className={isFlipped ? 'math-ltr' : ''}>{isFlipped ? card.label : '؟'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== ENGINE 3: GRID HUNTER 4×4 ==================== */}
      {selectedGame.engine === 'grid_hunter' && gridRound && (
        <div className="surface-card p-5 sm:p-6 space-y-5">
          <div className="text-center space-y-1">
            <h3 className="text-sm sm:text-base font-black text-slate-950 dark:text-white">
              {gridRound.ruleTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {gridRound.ruleHint} · پیداشده: {gridFound.length} از {gridRound.targetCount}
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-lg mx-auto">
            {gridRound.cells.map((cell) => {
              const hit = gridFound.includes(cell.id);
              const miss = gridWrong.includes(cell.id);
              return (
                <button
                  key={cell.id}
                  type="button"
                  onClick={() => handleGridCellClick(cell.id, cell.isTarget)}
                  className={`min-h-[60px] sm:min-h-[68px] p-2 rounded-2xl border-2 text-xs sm:text-sm font-extrabold math-ltr transition-all cursor-pointer ${
                    hit
                      ? 'border-emerald-500 bg-emerald-500 text-white scale-95'
                      : miss
                      ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 opacity-60'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white hover:border-blue-500'
                  }`}
                >
                  {cell.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== ENGINE 4: TARGET BUILDER ==================== */}
      {selectedGame.engine === 'target_builder' && targetRound && (
        <div className="surface-card p-6 sm:p-8 space-y-6 text-center">
          <div className="space-y-2">
            <p className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
              {targetRound.prompt}
            </p>
            <div className="inline-flex flex-col items-center px-8 py-3.5 rounded-2xl bg-slate-900 text-white">
              <span className="text-[11px] text-slate-400">هدف مرحله</span>
              <span className="text-2xl sm:text-3xl font-black math-ltr mt-0.5">
                {targetRound.targetLabel}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            {targetRound.tiles.map((t) => {
              const picked = selectedTiles.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTargetToggleTile(t.id)}
                  className={`min-h-[56px] rounded-2xl border-2 text-base font-extrabold math-ltr transition-all cursor-pointer ${
                    picked
                      ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white hover:border-blue-400'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
              مجموع انتخاب‌شده:{' '}
              <strong className="math-ltr text-sm">
                {Number(
                  targetRound.tiles
                    .filter((t) => selectedTiles.includes(t.id))
                    .reduce((acc, t) => acc + t.value, 0)
                    .toFixed(2)
                )}
              </strong>
            </div>
            <button
              type="button"
              onClick={handleTargetSubmit}
              className="px-7 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold role-btn-primary cursor-pointer"
            >
              بررسی و ثبت ترکیب
            </button>
          </div>
        </div>
      )}

      {/* ==================== ENGINE 5: VISUAL SNIPER (INTERACTIVE SVG) ==================== */}
      {selectedGame.engine === 'visual_sniper' && sniperRound && (
        <div className="surface-card p-5 sm:p-6 space-y-5 text-center">
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-black text-slate-950 dark:text-white">
              {sniperRound.prompt}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{sniperRound.hint}</p>
          </div>

          {(sniperRound.mode === 'coord_point' || sniperRound.mode === 'slope_line') && (
            <div className="flex justify-center">
              <svg
                viewBox="0 0 320 320"
                className="w-full max-w-[330px] h-auto rounded-2xl bg-slate-950 border border-slate-800 select-none"
                role="img"
                aria-label="صفحه مختصات تعاملی"
              >
                {/* Grid lines from -4 to 4 */}
                {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((v) => {
                  const pos = 160 + v * 32;
                  const isAxis = v === 0;
                  return (
                    <g key={v}>
                      <line
                        x1={pos}
                        y1={24}
                        x2={pos}
                        y2={296}
                        stroke={isAxis ? '#60a5fa' : '#1e293b'}
                        strokeWidth={isAxis ? 2 : 1}
                      />
                      <line
                        x1={24}
                        y1={pos}
                        x2={296}
                        y2={pos}
                        stroke={isAxis ? '#60a5fa' : '#1e293b'}
                        strokeWidth={isAxis ? 2 : 1}
                      />
                      {v !== 0 && (
                        <>
                          <text x={pos} y={176} fill="#94a3b8" fontSize="10" textAnchor="middle">
                            {v}
                          </text>
                          <text x={148} y={164 - v * 32} fill="#94a3b8" fontSize="10" textAnchor="end">
                            {v}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Y-intercept marker for slope_line mode */}
                {sniperRound.mode === 'slope_line' && sniperRound.lineB !== undefined && (
                  <circle
                    cx={160}
                    cy={160 - sniperRound.lineB * 32}
                    r={6}
                    fill="#f59e0b"
                  />
                )}

                {/* Clickable lattice intersections */}
                {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((gx) =>
                  [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((gy) => {
                    const cx = 160 + gx * 32;
                    const cy = 160 - gy * 32;
                    const isPicked = sniperClicks && sniperClicks.x === gx && sniperClicks.y === gy;
                    return (
                      <g
                        key={`${gx}-${gy}`}
                        onClick={() => handleSniperCoordClick(gx, gy)}
                        className="cursor-pointer"
                      >
                        <circle cx={cx} cy={cy} r={12} fill="transparent" />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isPicked ? 7 : 3.2}
                          fill={
                            isPicked
                              ? sniperClicks.ok
                                ? '#10b981'
                                : '#f43f5e'
                              : '#475569'
                          }
                        />
                      </g>
                    );
                  })
                )}
              </svg>
            </div>
          )}

          {sniperRound.mode === 'angle_laser' && (
            <div className="space-y-4 max-w-md mx-auto">
              <svg
                viewBox="0 0 320 185"
                className="w-full h-auto rounded-2xl bg-slate-950 border border-slate-800"
                role="img"
                aria-label="نقاله لیزری تعاملی"
              >
                <path
                  d="M 40 160 A 120 120 0 0 1 280 160"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="2"
                />
                {[0, 30, 60, 90, 120, 150, 180].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  const x1 = 160 + Math.cos(rad) * 112;
                  const y1 = 160 - Math.sin(rad) * 112;
                  const x2 = 160 + Math.cos(rad) * 124;
                  const y2 = 160 - Math.sin(rad) * 124;
                  return (
                    <g key={deg}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#64748b" strokeWidth="2" />
                    </g>
                  );
                })}
                {/* Baseline ray */}
                <line x1="160" y1="160" x2="280" y2="160" stroke="#60a5fa" strokeWidth="3" />
                {/* Active laser ray */}
                <line
                  x1="160"
                  y1="160"
                  x2={160 + Math.cos((laserAngle * Math.PI) / 180) * 122}
                  y2={160 - Math.sin((laserAngle * Math.PI) / 180) * 122}
                  stroke="#f43f5e"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle cx="160" cy="160" r="6" fill="#f8fafc" />
                <text x="160" y="30" fill="#f8fafc" fontSize="14" fontWeight="bold" textAnchor="middle">
                  {laserAngle}°
                </text>
              </svg>

              <div className="space-y-3">
                <input
                  type="range"
                  aria-label="تنظیم زاویه پرتو لیزر"
                  min={5}
                  max={175}
                  step={5}
                  value={laserAngle}
                  onChange={(e) => setLaserAngle(Number(e.target.value))}
                  className="w-full accent-rose-600 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={handleLaserFire}
                  className="px-7 py-2.5 rounded-xl text-sm font-extrabold role-btn-primary cursor-pointer"
                >
                  شلیک پرتو روی {laserAngle}°
                </button>
              </div>
            </div>
          )}

          {sniperRound.mode === 'area_rect' && (
            <div className="space-y-4 max-w-md mx-auto">
              <svg
                viewBox="0 0 280 220"
                className="w-full h-auto rounded-2xl bg-slate-950 border border-slate-800"
                role="img"
                aria-label="صفحه شطرنجی مساحت"
              >
                {Array.from({ length: 8 }, (_, i) => (
                  <line key={`v-${i}`} x1={20 + i * 34} y1={18} x2={20 + i * 34} y2={202} stroke="#1e293b" />
                ))}
                {Array.from({ length: 6 }, (_, i) => (
                  <line key={`h-${i}`} x1={20} y1={18 + i * 36} x2={258} y2={18 + i * 36} stroke="#1e293b" />
                ))}
                {sniperRound.areaShape === 'triangle' ? (
                  <polygon
                    points={`20,198 ${20 + rectW * 34},198 20,${198 - rectH * 36}`}
                    fill="rgba(245, 158, 11, 0.35)"
                    stroke="#f59e0b"
                    strokeWidth="3"
                  />
                ) : (
                  <rect
                    x={20}
                    y={198 - rectH * 36}
                    width={rectW * 34}
                    height={rectH * 36}
                    fill="rgba(59, 130, 246, 0.35)"
                    stroke="#3b82f6"
                    strokeWidth="3"
                  />
                )}
              </svg>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <label className="space-y-1 font-bold text-slate-700 dark:text-slate-300">
                  <span>{sniperRound.areaShape === 'triangle' ? 'قاعده' : 'طول'}: {rectW}</span>
                  <input
                    type="range"
                    min={1}
                    max={7}
                    value={rectW}
                    onChange={(e) => setRectW(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </label>
                <label className="space-y-1 font-bold text-slate-700 dark:text-slate-300">
                  <span>{sniperRound.areaShape === 'triangle' ? 'ارتفاع' : 'عرض'}: {rectH}</span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={rectH}
                    onChange={(e) => setRectH(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={handleAreaSubmit}
                className="px-7 py-2.5 rounded-xl text-sm font-extrabold role-btn-primary cursor-pointer"
              >
                ثبت شکل (مساحت فعلی:{' '}
                {sniperRound.areaShape === 'triangle' ? (rectW * rectH) / 2 : rectW * rectH})
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== ENGINE 6: LOGIC DEFUSER ==================== */}
      {selectedGame.engine === 'logic_defuser' && defuserRound && (
        <div className="surface-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs">
            <span className="px-3 py-1 rounded-lg role-soft-box font-bold">
              {defuserRound.stageBadge}
            </span>
            <span className="font-bold text-slate-500">مرحله {defuserStage} از ۵</span>
          </div>

          <p className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white leading-8 text-center">
            {defuserRound.prompt}
          </p>

          <div className="grid grid-cols-2 gap-3 max-w-xl mx-auto">
            {defuserRound.options.map((opt, idx) => (
              <button
                key={`${opt}-${idx}`}
                type="button"
                onClick={() => handleDefuserPick(idx)}
                className="min-h-[56px] px-4 py-3.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-base font-extrabold text-slate-900 dark:text-white math-ltr transition-all cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            راهنما: {defuserRound.formulaHint}
          </p>
        </div>
      )}
    </div>
  );
}
