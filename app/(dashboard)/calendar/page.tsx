export const instant = false;

import { CalendarView } from "@/components/calendar/calendar-view";

export const metadata = { title: "Calendário — Cozy Tasks" };

export default function CalendarPage() {
  return <CalendarView />;
}
