import { signInWithPopup, signOut } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db, googleProvider, handleFirestoreError, OperationType } from "../firebase";
import type {
  AppState,
  SquadMemberProgress,
  StudySquadInfo,
  TargetLanguage,
  ThemeId,
  VideoSummaryRecord,
} from "../types/learning";

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function getTodayIsoDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)];
  }
  return code;
}

export function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export function isValidInviteCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code);
}

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser() {
  await signOut(auth);
}

function clampInt(n: number, min: number, max: number): number {
  const v = Math.round(Number.isFinite(n) ? n : min);
  return Math.max(min, Math.min(max, v));
}

function buildUserProfileFields(state: AppState) {
  const today = getTodayIsoDate();
  const todayCount = state.dailyCheckInCounts[today] ?? 0;
  const recentCheckIns = [...state.checkedInDates].sort().slice(-31);
  const s = state.settings;
  const squadCode = isValidInviteCode(s.joinedSquadId) ? s.joinedSquadId : "";
  const safeAvatar =
    typeof s.avatarDataUrl === "string" && s.avatarDataUrl.length <= 58000 ? s.avatarDataUrl : "";

  return {
    childName: (s.childName || "乐乐").trim().slice(0, 40) || "乐乐",
    country: (s.country || "").trim().slice(0, 40),
    city: (s.city || "").trim().slice(0, 40),
    studyDuration: (s.studyDuration || "1 - 2 年").trim().slice(0, 40),
    avatarDataUrl: safeAvatar,
    grade: (s.grade || "小学三年级").trim().slice(0, 30) || "小学三年级",
    school: (s.school || "").trim().slice(0, 80),
    motto: (s.motto || "").trim().slice(0, 100),
    targetLanguage: s.targetLanguage,
    goalTrack: s.goalTrack,
    levelLabel: (s.levelLabel || "待完成 5 分钟水平自测").trim().slice(0, 40),
    interests: (s.interests || []).map((t) => t.trim().slice(0, 24)).filter(Boolean).slice(0, 8),
    dailyMinutesGoal: clampInt(s.dailyMinutesGoal, 5, 120),
    themeId: s.themeId,
    joinedSquadId: squadCode,
    streakDays: clampInt(state.checkedInDates.length, 0, 3650),
    xp: clampInt(state.xp, 0, 1000000),
    todayDate: today,
    todayCount: clampInt(todayCount, 0, 500),
    recentCheckIns,
    completedVideoCount: clampInt(state.completedVideoIds.length, 0, 5000),
    radarScores: {
      speaking: clampInt(state.radarScores?.speaking ?? 60, 0, 100),
      listening: clampInt(state.radarScores?.listening ?? 60, 0, 100),
      reading: clampInt(state.radarScores?.reading ?? 60, 0, 100),
      grammar: clampInt(state.radarScores?.grammar ?? 60, 0, 100),
      writing: clampInt(state.radarScores?.writing ?? 60, 0, 100),
    },
    lastAssessmentDate: (state.latestAssessment?.completedAt || "").slice(0, 20),
    lastAssessmentSummary: (state.latestAssessment?.parentNoteZh || "").slice(0, 240),
  };
}

function buildSquadMemberFields(state: AppState) {
  const today = getTodayIsoDate();
  const todayCount = state.dailyCheckInCounts[today] ?? 0;
  const recentDates = [...state.checkedInDates].sort().slice(-14);
  const s = state.settings;
  const dailyGoalCount = clampInt(Math.max(1, Math.round(s.dailyMinutesGoal / 5)), 1, 50);

  return {
    childName: (s.childName || "乐乐").trim().slice(0, 40) || "乐乐",
    grade: (s.grade || "小学三年级").trim().slice(0, 30),
    school: (s.school || "").trim().slice(0, 80),
    themeId: s.themeId as ThemeId,
    targetLanguage: s.targetLanguage as TargetLanguage,
    todayDate: today,
    todayCount: clampInt(todayCount, 0, 500),
    dailyGoalCount,
    streakDays: clampInt(state.checkedInDates.length, 0, 3650),
    xp: clampInt(state.xp, 0, 1000000),
    completedVideoCount: clampInt(state.completedVideoIds.length, 0, 5000),
    recentDates,
  };
}

export async function fetchUserProfile(uid: string) {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    return snap.data() as Record<string, unknown>;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function syncUserProfile(uid: string, state: AppState): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, "users", uid);
  const fields = buildUserProfileFields(state);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveVideoSummaryToCloud(
  uid: string,
  record: VideoSummaryRecord
): Promise<void> {
  const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
  const path = `users/${uid}/videoSummaries/${safeId}`;
  try {
    await setDoc(doc(db, "users", uid, "videoSummaries", safeId), {
      uid,
      videoId: record.videoId.slice(0, 40),
      videoTitle: record.videoTitle.slice(0, 160),
      language: record.language,
      summaryText: record.summaryText.slice(0, 600),
      score: clampInt(record.score, 0, 100),
      feedbackZh: record.feedbackZh.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchSquadInfo(squadId: string): Promise<StudySquadInfo | null> {
  const code = normalizeInviteCode(squadId);
  if (!isValidInviteCode(code)) return null;
  const path = `squads/${code}`;
  try {
    const snap = await getDoc(doc(db, "squads", code));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      squadId: String(data.squadId || code),
      name: String(data.name || "星语打卡小队"),
      goalLabel: String(data.goalLabel || "每日坚持开口与听看打卡"),
      ownerId: String(data.ownerId || ""),
      ownerName: String(data.ownerName || "队长"),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createStudySquad(
  uid: string,
  state: AppState,
  name: string,
  goalLabel: string
): Promise<StudySquadInfo> {
  const cleanName = name.trim().slice(0, 40) || `${state.settings.childName || "乐乐"}的打卡小队`;
  const cleanGoal = goalLabel.trim().slice(0, 60) || "每天 15 分钟动画听看 + 口语打卡";
  const ownerName = (state.settings.childName || "乐乐").trim().slice(0, 40) || "乐乐";

  let code = generateInviteCode();
  for (let attempt = 0; attempt < 4; attempt++) {
    const check = await getDoc(doc(db, "squads", code));
    if (!check.exists()) break;
    code = generateInviteCode();
  }

  const squadPath = `squads/${code}`;
  try {
    await setDoc(doc(db, "squads", code), {
      squadId: code,
      name: cleanName,
      goalLabel: cleanGoal,
      ownerId: uid,
      ownerName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, squadPath);
  }

  const memberPath = `squads/${code}/members/${uid}`;
  try {
    await setDoc(doc(db, "squads", code, "members", uid), {
      uid,
      squadId: code,
      ...buildSquadMemberFields(state),
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, memberPath);
  }

  const nextState: AppState = {
    ...state,
    settings: {
      ...state.settings,
      joinedSquadId: code,
    },
  };
  await syncUserProfile(uid, nextState);

  return {
    squadId: code,
    name: cleanName,
    goalLabel: cleanGoal,
    ownerId: uid,
    ownerName,
  };
}

export async function joinStudySquad(
  uid: string,
  state: AppState,
  rawCode: string
): Promise<StudySquadInfo> {
  const code = normalizeInviteCode(rawCode);
  if (!isValidInviteCode(code)) {
    throw new Error("请输入 6 位大写字母或数字组成的小队邀请码。");
  }

  const squad = await fetchSquadInfo(code);
  if (!squad) {
    throw new Error(`未找到邀请码「${code}」对应的小队，请向队长确认邀请码。`);
  }

  const memberPath = `squads/${code}/members/${uid}`;
  const memberRef = doc(db, "squads", code, "members", uid);
  const memberFields = buildSquadMemberFields(state);

  try {
    const existing = await getDoc(memberRef);
    if (!existing.exists()) {
      await setDoc(memberRef, {
        uid,
        squadId: code,
        ...memberFields,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(memberRef, {
        ...memberFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, memberPath);
  }

  const nextState: AppState = {
    ...state,
    settings: {
      ...state.settings,
      joinedSquadId: code,
    },
  };
  await syncUserProfile(uid, nextState);

  return squad;
}

export async function syncSquadMemberProgress(
  uid: string,
  squadId: string,
  state: AppState
): Promise<void> {
  const code = normalizeInviteCode(squadId);
  if (!isValidInviteCode(code)) return;

  const memberPath = `squads/${code}/members/${uid}`;
  const memberRef = doc(db, "squads", code, "members", uid);
  const memberFields = buildSquadMemberFields(state);

  try {
    const existing = await getDoc(memberRef);
    if (existing.exists()) {
      await updateDoc(memberRef, {
        ...memberFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      const squadSnap = await getDoc(doc(db, "squads", code));
      if (squadSnap.exists()) {
        await setDoc(memberRef, {
          uid,
          squadId: code,
          ...memberFields,
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, memberPath);
  }
}

export async function leaveStudySquad(uid: string, squadId: string, state: AppState): Promise<void> {
  const code = normalizeInviteCode(squadId);
  if (isValidInviteCode(code)) {
    const memberPath = `squads/${code}/members/${uid}`;
    try {
      await deleteDoc(doc(db, "squads", code, "members", uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, memberPath);
    }
  }
  const nextState: AppState = {
    ...state,
    settings: {
      ...state.settings,
      joinedSquadId: "",
    },
  };
  await syncUserProfile(uid, nextState);
}

export function subscribeToSquadMembers(
  squadId: string,
  onMembers: (members: SquadMemberProgress[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const code = normalizeInviteCode(squadId);
  const path = `squads/${code}/members`;
  const membersCol = collection(db, "squads", code, "members");

  return onSnapshot(
    membersCol,
    (snapshot) => {
      const list: SquadMemberProgress[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          squadId: String(data.squadId || code),
          childName: String(data.childName || "小伙伴"),
          grade: String(data.grade || "小学三年级"),
          school: String(data.school || ""),
          themeId: (data.themeId as ThemeId) || "mecha",
          targetLanguage: (data.targetLanguage as TargetLanguage) || "en",
          todayDate: String(data.todayDate || ""),
          todayCount: Number(data.todayCount) || 0,
          dailyGoalCount: Math.max(1, Number(data.dailyGoalCount) || 3),
          streakDays: Number(data.streakDays) || 0,
          xp: Number(data.xp) || 0,
          completedVideoCount: Number(data.completedVideoCount) || 0,
          recentDates: Array.isArray(data.recentDates)
            ? data.recentDates.map((x) => String(x))
            : [],
        };
      });

      const today = getTodayIsoDate();
      list.sort((a, b) => {
        const aToday = a.todayDate === today ? a.todayCount : 0;
        const bToday = b.todayDate === today ? b.todayCount : 0;
        if (bToday !== aToday) return bToday - aToday;
        if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
        return b.xp - a.xp;
      });

      onMembers(list);
    },
    (err) => {
      console.error("Squad members listener error:", err);
      if (onError) {
        onError("同步小队成员进度失败，请确认你仍是该小队成员。");
      } else {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    }
  );
}
