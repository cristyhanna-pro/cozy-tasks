import { google } from "googleapis";
import type { Task } from "@/types/database.types";

function getClient(accessToken: string) {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  auth.setCredentials({ access_token: accessToken });
  return google.calendar({ version: "v3", auth });
}

function taskToEvent(task: Task) {
  const date = task.due_date!.slice(0, 10);
  return {
    summary: task.title,
    description: task.description ?? undefined,
    start: { date },
    end: { date },
    extendedProperties: {
      private: { cozyTaskId: task.id },
    },
  };
}

export async function createCalendarEvent(
  accessToken: string,
  task: Task,
  calendarId = "primary"
): Promise<string | null> {
  try {
    const calendar = getClient(accessToken);
    const { data } = await calendar.events.insert({
      calendarId,
      requestBody: taskToEvent(task),
    });
    return data.id ?? null;
  } catch {
    return null;
  }
}

export async function updateCalendarEvent(
  accessToken: string,
  eventId: string,
  task: Task,
  calendarId = "primary"
): Promise<boolean> {
  try {
    const calendar = getClient(accessToken);
    await calendar.events.update({
      calendarId,
      eventId,
      requestBody: taskToEvent(task),
    });
    return true;
  } catch {
    return false;
  }
}

export async function deleteCalendarEvent(
  accessToken: string,
  eventId: string,
  calendarId = "primary"
): Promise<boolean> {
  try {
    const calendar = getClient(accessToken);
    await calendar.events.delete({ calendarId, eventId });
    return true;
  } catch {
    return false;
  }
}
