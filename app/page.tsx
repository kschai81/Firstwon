"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpenText,
  CheckCircle2,
  Circle,
  Clock3,
  FlaskConical,
  Gem,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

type TaskType = "study" | "play";
type TaskPriority = 1 | 2 | 3;

type Task = {
  id: string;
  title: string;
  minutes: number;
  type: TaskType;
  priority: TaskPriority;
  completed: boolean;
  createdAt: number;
};

type PersistedState = {
  tasks: Task[];
  draftTitle: string;
  draftMinutes: number;
  draftType: TaskType;
  draftPriority: TaskPriority;
};

const STORAGE_KEY = "time-puzzle-state-v1";
const HALF_HOUR = 30;
const DEADLINE_MINUTES = 21 * 60 + 50;
const QUEST_SUGGESTION = "30분 동안 스트레칭/독서 퀘스트를 수행할까요?";

const priorityLabels: Record<TaskPriority, string> = {
  1: "가벼움",
  2: "중요",
  3: "아주 중요",
};

function roundToNextHalfHour(minutes: number) {
  return Math.ceil(minutes / HALF_HOUR) * HALF_HOUR;
}

function formatClock(totalMinutes: number) {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const period = hours >= 12 ? "오후" : "오전";
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;

  return `${period} ${displayHour}:${minutes.toString().padStart(2, "0")}`;
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  if (hours === 0) {
    return `${remainder}분`;
  }

  if (remainder === 0) {
    return `${hours}시간`;
  }

  return `${hours}시간 ${remainder}분`;
}

function getTaskColors(task: Pick<Task, "type" | "completed">) {
  if (task.completed) {
    return "border-yellow-200 bg-yellow-100/90 text-slate-700 shadow-[0_18px_40px_rgba(250,204,21,0.22)]";
  }

  return task.type === "study"
    ? "border-sky-200 bg-sky-100/90 text-slate-800 shadow-[0_18px_40px_rgba(59,130,246,0.15)]"
    : "border-rose-200 bg-rose-100/90 text-slate-800 shadow-[0_18px_40px_rgba(244,63,94,0.16)]";
}

function getKnobColors(task: Pick<Task, "type" | "completed">) {
  if (task.completed) {
    return "border-yellow-200 bg-yellow-100";
  }

  return task.type === "study"
    ? "border-sky-200 bg-sky-100"
    : "border-rose-200 bg-rose-100";
}

function isValidTask(value: unknown): value is Task {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<Task>;

  return Boolean(
    typeof candidate.id === "string" &&
      typeof candidate.title === "string" &&
      typeof candidate.minutes === "number" &&
      (candidate.type === "study" || candidate.type === "play") &&
      (candidate.priority === 1 ||
        candidate.priority === 2 ||
        candidate.priority === 3) &&
      typeof candidate.completed === "boolean" &&
      typeof candidate.createdAt === "number",
  );
}

function isPersistedState(value: unknown): value is PersistedState {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<PersistedState>;

  return Boolean(
    Array.isArray(candidate.tasks) &&
      candidate.tasks.every(isValidTask) &&
      typeof candidate.draftTitle === "string" &&
      typeof candidate.draftMinutes === "number" &&
      (candidate.draftType === "study" || candidate.draftType === "play") &&
      (candidate.draftPriority === 1 ||
        candidate.draftPriority === 2 ||
        candidate.draftPriority === 3),
  );
}

export default function HomePage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftMinutes, setDraftMinutes] = useState(HALF_HOUR);
  const [draftType, setDraftType] = useState<TaskType>("study");
  const [draftPriority, setDraftPriority] = useState<TaskPriority>(2);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isOverflowPopupOpen, setIsOverflowPopupOpen] = useState(false);
  const previousOverflowRef = useRef(0);

  useEffect(() => {
    setCurrentTime(new Date());

    const timer = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 60_000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const rawState = window.localStorage.getItem(STORAGE_KEY);

      if (rawState) {
        const parsed = JSON.parse(rawState) as unknown;

        if (isPersistedState(parsed)) {
          setTasks(parsed.tasks);
          setDraftTitle(parsed.draftTitle);
          setDraftMinutes(parsed.draftMinutes);
          setDraftType(parsed.draftType);
          setDraftPriority(parsed.draftPriority);
        }
      }
    } catch (error) {
      console.error("저장된 퍼즐 데이터를 불러오지 못했습니다.", error);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const nextState: PersistedState = {
      tasks,
      draftTitle,
      draftMinutes,
      draftType,
      draftPriority,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  }, [draftMinutes, draftPriority, draftTitle, draftType, isHydrated, tasks]);

  const currentMinutes = currentTime
    ? currentTime.getHours() * 60 + currentTime.getMinutes()
    : 0;
  const scheduleStartMinutes = roundToNextHalfHour(currentMinutes);
  const availableMinutes = Math.max(0, DEADLINE_MINUTES - scheduleStartMinutes);
  const plannedMinutes = tasks.reduce((sum, task) => sum + task.minutes, 0);
  const completedMinutes = tasks
    .filter((task) => task.completed)
    .reduce((sum, task) => sum + task.minutes, 0);
  const overflowMinutes = Math.max(0, plannedMinutes - availableMinutes);
  const freeMinutes = Math.max(0, availableMinutes - plannedMinutes);
  const progressValue = availableMinutes
    ? Math.min(100, (plannedMinutes / availableMinutes) * 100)
    : 100;
  const completionValue = plannedMinutes
    ? Math.round((completedMinutes / plannedMinutes) * 100)
    : 0;

  const scheduledTasks = useMemo(() => {
    let cursor = scheduleStartMinutes;

    return tasks.map((task) => {
      const startMinutes = cursor;
      const endMinutes = cursor + task.minutes;
      cursor = endMinutes;

      return {
        ...task,
        startMinutes,
        endMinutes,
      };
    });
  }, [scheduleStartMinutes, tasks]);

  const compressCandidate = useMemo(() => {
    return [...tasks]
      .filter((task) => task.type === "play" && task.minutes >= HALF_HOUR)
      .sort((left, right) => right.minutes - left.minutes)[0];
  }, [tasks]);

  const tomorrowCandidate = useMemo(() => {
    return [...tasks].sort(
      (left, right) =>
        left.priority - right.priority || right.createdAt - left.createdAt,
    )[0];
  }, [tasks]);

  useEffect(() => {
    if (overflowMinutes > 0 && previousOverflowRef.current === 0) {
      setIsOverflowPopupOpen(true);
    }

    if (overflowMinutes === 0) {
      setIsOverflowPopupOpen(false);
    }

    previousOverflowRef.current = overflowMinutes;
  }, [overflowMinutes]);

  function changeDraftMinutes(delta: number) {
    setDraftMinutes((current) => Math.max(HALF_HOUR, current + delta));
  }

  function addTask() {
    const trimmedTitle = draftTitle.trim();

    if (!trimmedTitle) {
      return;
    }

    setTasks((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        title: trimmedTitle,
        minutes: draftMinutes,
        type: draftType,
        priority: draftPriority,
        completed: false,
        createdAt: Date.now(),
      },
    ]);
    setDraftTitle("");
    setDraftMinutes(HALF_HOUR);
    setDraftType("study");
    setDraftPriority(2);
  }

  function toggleCompleted(taskId: string) {
    setTasks((current) =>
      current.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  function updateTaskMinutes(taskId: string, delta: number) {
    setTasks((current) =>
      current.map((task) =>
        task.id === taskId
          ? { ...task, minutes: Math.max(HALF_HOUR, task.minutes + delta) }
          : task,
      ),
    );
  }

  function deleteTask(taskId: string) {
    setTasks((current) => current.filter((task) => task.id !== taskId));
  }

  function applyCompressRecommendation() {
    if (!compressCandidate) {
      return;
    }

    setTasks((current) =>
      current.flatMap((task) => {
        if (task.id !== compressCandidate.id) {
          return [task];
        }

        const nextMinutes = task.minutes - HALF_HOUR;

        return nextMinutes > 0 ? [{ ...task, minutes: nextMinutes }] : [];
      }),
    );
  }

  function moveToTomorrow() {
    if (!tomorrowCandidate) {
      return;
    }

    setTasks((current) =>
      current.filter((task) => task.id !== tomorrowCandidate.id),
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff1f2,_#eff6ff_42%,_#fefce8_100%)] px-4 py-6 text-slate-800 md:px-8 md:py-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <section className="rounded-[2rem] border-4 border-white/80 bg-white/80 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur md:p-8">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-yellow-100 px-4 py-2 text-sm font-bold text-yellow-700">
                <Sparkles className="h-5 w-5" />
                퍼즐 미션 진행 중
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-[0.25em] text-sky-500">
                  TIME PUZZLE
                </p>
                <h1 className="mt-2 text-3xl font-black text-slate-900 md:text-5xl">
                  오늘의 목표: 오후 9시 50분까지 마치기!
                </h1>
                <p className="mt-3 max-w-3xl text-base font-semibold text-slate-600 md:text-xl">
                  공부와 놀이 퍼즐 조각을 쌓아서 오늘 밤 9시 50분 전에
                  완성해 보세요. 모든 시간은 30분 단위 버튼으로만 조절할 수
                  있어요.
                </p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-3xl bg-sky-50 px-5 py-4">
                <p className="text-sm font-bold text-sky-600">지금 시각</p>
                <p className="mt-2 text-2xl font-black text-slate-900">
                  {currentTime ? formatClock(currentMinutes) : "불러오는 중..."}
                </p>
              </div>
              <div className="rounded-3xl bg-violet-50 px-5 py-4">
                <p className="text-sm font-bold text-violet-600">계획 종료</p>
                <p className="mt-2 text-2xl font-black text-slate-900">
                  {formatClock(scheduleStartMinutes + plannedMinutes)}
                </p>
              </div>
              <div className="rounded-3xl bg-amber-50 px-5 py-4">
                <p className="text-sm font-bold text-amber-600">남은 여유</p>
                <p className="mt-2 text-2xl font-black text-slate-900">
                  {overflowMinutes > 0
                    ? `-${formatDuration(overflowMinutes)}`
                    : formatDuration(freeMinutes)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-[2rem] bg-slate-900/95 p-5 text-white md:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-bold text-slate-300">
                  전체 시간 진행바
                </p>
                <p className="mt-2 text-2xl font-black md:text-3xl">
                  {formatDuration(plannedMinutes)} / {formatDuration(availableMinutes)}
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-full bg-white/10 px-4 py-3 text-sm font-bold text-slate-100">
                <Clock3 className="h-5 w-5 text-yellow-300" />
                시작 기준 {formatClock(scheduleStartMinutes)} - 마감{" "}
                {formatClock(DEADLINE_MINUTES)}
              </div>
            </div>

            <div className="mt-4 h-6 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  overflowMinutes > 0
                    ? "bg-gradient-to-r from-rose-400 to-orange-400"
                    : "bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300"
                }`}
                style={{ width: `${Math.max(progressValue, plannedMinutes ? 8 : 0)}%` }}
              />
            </div>

            <div className="mt-4 grid gap-3 text-sm font-bold text-slate-200 md:grid-cols-3">
              <p>
                퍼즐 달성률 <span className="text-white">{completionValue}%</span>
              </p>
              <p>
                공부+놀이 합계{" "}
                <span className="text-white">{tasks.length}개 조각</span>
              </p>
              <p>
                상태{" "}
                <span className="text-white">
                  {overflowMinutes > 0
                    ? "추천 팝업 확인 필요"
                    : freeMinutes >= HALF_HOUR
                      ? "보너스 퀘스트 가능"
                      : "딱 맞는 일정"}
                </span>
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
          <section className="space-y-6">
            <div className="rounded-[2rem] border-4 border-white/80 bg-white/85 p-6 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-sky-100 p-3 text-sky-600">
                  <BookOpenText className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900">
                    시간 입력 컨트롤
                  </h2>
                  <p className="text-sm font-semibold text-slate-500">
                    30분 단위 버튼으로만 시간을 바꿀 수 있어요.
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <label className="block">
                  <span className="mb-2 block text-sm font-black text-slate-600">
                    퍼즐 이름
                  </span>
                  <input
                    value={draftTitle}
                    onChange={(event) => setDraftTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        addTask();
                      }
                    }}
                    placeholder="예: 수학 숙제, 레고 놀이"
                    className="h-16 w-full rounded-3xl border-2 border-slate-200 bg-slate-50 px-5 text-lg font-bold text-slate-900 outline-none transition focus:border-sky-300 focus:bg-white"
                  />
                </label>

                <div>
                  <p className="mb-3 text-sm font-black text-slate-600">
                    공부 / 놀이 선택
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setDraftType("study")}
                      className={`flex min-h-20 items-center justify-center gap-3 rounded-3xl border-2 px-4 py-4 text-lg font-black transition ${
                        draftType === "study"
                          ? "border-sky-300 bg-sky-100 text-sky-700"
                          : "border-slate-200 bg-slate-50 text-slate-500"
                      }`}
                    >
                      <Gem className="h-7 w-7" />
                      공부 퍼즐
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftType("play")}
                      className={`flex min-h-20 items-center justify-center gap-3 rounded-3xl border-2 px-4 py-4 text-lg font-black transition ${
                        draftType === "play"
                          ? "border-rose-300 bg-rose-100 text-rose-700"
                          : "border-slate-200 bg-slate-50 text-slate-500"
                      }`}
                    >
                      <FlaskConical className="h-7 w-7" />
                      놀이 퍼즐
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-3 text-sm font-black text-slate-600">
                    시간 조절
                  </p>
                  <div className="flex items-center justify-between rounded-[2rem] bg-violet-50 px-4 py-4">
                    <button
                      type="button"
                      onClick={() => changeDraftMinutes(-HALF_HOUR)}
                      className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-violet-700 shadow-md transition hover:scale-105 active:scale-95"
                    >
                      <Minus className="h-7 w-7" />
                    </button>
                    <div className="text-center">
                      <p className="text-sm font-bold text-violet-500">선택 시간</p>
                      <p className="text-3xl font-black text-slate-900">
                        {formatDuration(draftMinutes)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => changeDraftMinutes(HALF_HOUR)}
                      className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-violet-700 shadow-md transition hover:scale-105 active:scale-95"
                    >
                      <Plus className="h-7 w-7" />
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-3 text-sm font-black text-slate-600">
                    우선순위
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {([1, 2, 3] as const).map((priority) => (
                      <button
                        key={priority}
                        type="button"
                        onClick={() => setDraftPriority(priority)}
                        className={`rounded-3xl px-3 py-4 text-base font-black transition ${
                          draftPriority === priority
                            ? "bg-amber-200 text-amber-900"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {priority}단계
                        <span className="mt-1 block text-xs font-bold">
                          {priorityLabels[priority]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={addTask}
                  disabled={!draftTitle.trim()}
                  className="flex min-h-16 w-full items-center justify-center gap-3 rounded-3xl bg-gradient-to-r from-sky-500 to-violet-500 px-6 py-4 text-xl font-black text-white shadow-lg transition enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-7 w-7" />
                  타임 보드에 퍼즐 추가
                </button>
              </div>
            </div>

            {freeMinutes >= HALF_HOUR ? (
              <div className="rounded-[2rem] border-4 border-emerald-100 bg-emerald-50 p-6 shadow-[0_18px_40px_rgba(16,185,129,0.12)]">
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-white p-3 text-emerald-600">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-black uppercase tracking-[0.2em] text-emerald-500">
                      빈 시간 활용 추천
                    </p>
                    <h3 className="mt-1 text-2xl font-black text-slate-900">
                      {QUEST_SUGGESTION}
                    </h3>
                    <p className="mt-2 text-base font-semibold text-slate-600">
                      지금 계획을 마치고도 {formatDuration(freeMinutes)} 이 남아요.
                      마지막 여유 시간에 짧은 스트레칭이나 독서를 넣어 보세요.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="rounded-[2rem] border-4 border-white/80 bg-white/85 p-6 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
              <h3 className="text-2xl font-black text-slate-900">
                퍼즐 규칙 요약
              </h3>
              <ul className="mt-4 space-y-3 text-base font-semibold text-slate-600">
                <li>• 공부는 파란 퍼즐, 놀이는 빨간 퍼즐 조각으로 표시돼요.</li>
                <li>• 모든 시간 변경은 [+]와 [-] 버튼으로만 30분씩 움직여요.</li>
                <li>• 마감 시간을 넘기면 즉시 추천 팝업이 열려요.</li>
                <li>• 완료 체크를 누르면 반짝이며 완료 색으로 바뀌어요.</li>
              </ul>
            </div>
          </section>

          <section className="rounded-[2rem] border-4 border-white/80 bg-white/85 p-6 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.25em] text-rose-400">
                  Time Board
                </p>
                <h2 className="mt-1 text-3xl font-black text-slate-900">
                  오늘의 퍼즐 블록
                </h2>
              </div>
              <div className="rounded-full bg-slate-100 px-4 py-3 text-sm font-black text-slate-600">
                총 {tasks.length}개 / 완료 {tasks.filter((task) => task.completed).length}개
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {scheduledTasks.length === 0 ? (
                <div className="rounded-[2rem] border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center">
                  <p className="text-xl font-black text-slate-500">
                    아직 퍼즐 블록이 없어요.
                  </p>
                  <p className="mt-2 text-base font-semibold text-slate-400">
                    왼쪽 컨트롤에서 공부나 놀이 퍼즐을 추가해 보세요.
                  </p>
                </div>
              ) : (
                scheduledTasks.map((task, index) => {
                  const icon =
                    task.type === "study" ? (
                      <Gem className="h-7 w-7" />
                    ) : (
                      <FlaskConical className="h-7 w-7" />
                    );

                  return (
                    <article
                      key={task.id}
                      className={`animate-in relative rounded-[2rem] border-4 px-5 py-5 transition-all duration-300 md:px-6 ${getTaskColors(
                        task,
                      )} ${task.completed ? "animate-complete-glow" : ""}`}
                    >
                      <div
                        className={`absolute -left-3 top-8 h-7 w-7 rounded-full border-4 ${getKnobColors(
                          task,
                        )}`}
                      />
                      <div
                        className={`absolute -right-3 bottom-8 h-7 w-7 rounded-full border-4 ${getKnobColors(
                          task,
                        )}`}
                      />

                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex items-start gap-4">
                          <div
                            className={`rounded-2xl p-3 ${
                              task.type === "study"
                                ? "bg-white text-sky-600"
                                : "bg-white text-rose-600"
                            }`}
                          >
                            {icon}
                          </div>

                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-white/75 px-3 py-1 text-xs font-black text-slate-600">
                                #{index + 1}
                              </span>
                              <span className="rounded-full bg-white/75 px-3 py-1 text-xs font-black text-slate-600">
                                우선순위 {task.priority} · {priorityLabels[task.priority]}
                              </span>
                            </div>
                            <h3 className="mt-2 text-2xl font-black text-slate-900">
                              {task.title}
                            </h3>
                            <p className="mt-2 text-base font-bold text-slate-600">
                              {formatClock(task.startMinutes)} -{" "}
                              {formatClock(task.endMinutes)} ·{" "}
                              {formatDuration(task.minutes)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between gap-3 rounded-[1.5rem] bg-white/75 px-3 py-3">
                            <button
                              type="button"
                              onClick={() => updateTaskMinutes(task.id, -HALF_HOUR)}
                              disabled={task.minutes === HALF_HOUR}
                              className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-700 shadow transition enabled:hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Minus className="h-6 w-6" />
                            </button>
                            <div className="min-w-24 text-center text-lg font-black text-slate-900">
                              {formatDuration(task.minutes)}
                            </div>
                            <button
                              type="button"
                              onClick={() => updateTaskMinutes(task.id, HALF_HOUR)}
                              className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-700 shadow transition hover:scale-105"
                            >
                              <Plus className="h-6 w-6" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => toggleCompleted(task.id)}
                              className={`flex min-h-12 items-center gap-2 rounded-full px-4 py-3 text-sm font-black transition ${
                                task.completed
                                  ? "bg-slate-900 text-white"
                                  : "bg-white/80 text-slate-700"
                              }`}
                            >
                              {task.completed ? (
                                <CheckCircle2 className="h-5 w-5" />
                              ) : (
                                <Circle className="h-5 w-5" />
                              )}
                              실행 완료
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteTask(task.id)}
                              className="flex min-h-12 items-center gap-2 rounded-full bg-white/80 px-4 py-3 text-sm font-black text-slate-600 transition hover:bg-white"
                            >
                              <Trash2 className="h-5 w-5" />
                              삭제
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>

      {isOverflowPopupOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[2rem] border-4 border-white bg-white p-6 shadow-[0_30px_100px_rgba(15,23,42,0.2)] md:p-8">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-rose-100 p-3 text-rose-600">
                <Clock3 className="h-7 w-7" />
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-[0.2em] text-rose-500">
                  시간 초과 추천 시스템
                </p>
                <h2 className="mt-1 text-3xl font-black text-slate-900">
                  계획이 {formatDuration(overflowMinutes)} 만큼 길어요!
                </h2>
                <p className="mt-3 text-base font-semibold text-slate-600">
                  마감은 오후 9시 50분으로 고정이에요. 아래 추천 버튼을 눌러
                  빠르게 시간을 맞춰 보세요.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <button
                type="button"
                onClick={applyCompressRecommendation}
                disabled={!compressCandidate}
                className="rounded-[2rem] border-4 border-sky-100 bg-sky-50 p-5 text-left transition enabled:hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-500">
                  추천 옵션 1
                </p>
                <h3 className="mt-2 text-2xl font-black text-slate-900">
                  시간 압축
                </h3>
                <p className="mt-3 text-base font-semibold text-slate-600">
                  {compressCandidate
                    ? `"${compressCandidate.title}" 놀이 시간을 30분 줄여서 맞출게요.`
                    : "줄일 수 있는 놀이 퍼즐이 아직 없어요."}
                </p>
              </button>

              <button
                type="button"
                onClick={moveToTomorrow}
                disabled={!tomorrowCandidate}
                className="rounded-[2rem] border-4 border-amber-100 bg-amber-50 p-5 text-left transition enabled:hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <p className="text-sm font-black uppercase tracking-[0.2em] text-amber-500">
                  추천 옵션 2
                </p>
                <h3 className="mt-2 text-2xl font-black text-slate-900">
                  내일로 미루기
                </h3>
                <p className="mt-3 text-base font-semibold text-slate-600">
                  {tomorrowCandidate
                    ? `우선순위가 가장 낮은 "${tomorrowCandidate.title}" 퍼즐을 내일로 보내요.`
                    : "옮길 퍼즐이 없어요."}
                </p>
              </button>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOverflowPopupOpen(false)}
                className="rounded-full bg-slate-100 px-5 py-3 text-sm font-black text-slate-600 transition hover:bg-slate-200"
              >
                잠깐 닫기
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
