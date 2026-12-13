import type { DayData, WeekDay } from "../types";
import { getActiveEventId, getCurrentWeekDay } from "./util/timeUtils";

export const WEEK_KEYS: readonly WeekDay[] = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** Everything a view needs that does not depend on the view itself. */
export interface Scene {
    /** Always exactly 7 days, Monday first; missing days are empty. */
    week: DayData[];
    todayKey: WeekDay;
    activeEventId: string | null;
}

export function normalizeWeek(days: DayData[]): DayData[] {
    const list = Array.isArray(days) ? days : [];
    return WEEK_KEYS.map((key) => {
        const day = list.find((d) => d?.day === key);
        return day
            ? { ...day, label: day.label ?? key, events: day.events ?? [] }
            : { day: key, label: key, events: [] };
    });
}

export function buildScene(days: DayData[], now: Date = new Date()): Scene {
    const week = normalizeWeek(days);
    const todayKey = getCurrentWeekDay(now);
    const today = week.find((d) => d.day === todayKey) ?? week[0];
    return { week, todayKey, activeEventId: getActiveEventId(today, now) };
}
