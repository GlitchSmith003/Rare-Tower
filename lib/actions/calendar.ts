"use server";

import { revalidatePath } from "next/cache";
import type { EventCategory, EventStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser, canAccessJob } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { getRequestMeta } from "@/lib/request-meta";
import { parseDateOnly } from "@/lib/format";

function refresh() {
  revalidatePath("/", "layout");
}

export async function saveEventAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") || "");
  const jobId = String(formData.get("jobId") || "");
  if (!canAccessJob(user, jobId)) throw new Error("You cannot edit events on that job.");

  const title = String(formData.get("title") || "").trim();
  const category = String(formData.get("category") || "INSPECTION") as EventCategory;
  const date = String(formData.get("date") || "");
  const startTime = String(formData.get("startTime") || "") || null;
  const endTime = String(formData.get("endTime") || "") || null;
  const notes = String(formData.get("notes") || "");
  const assignedContactId = String(formData.get("assignedContactId") || "") || null;
  const status = String(formData.get("status") || "SCHEDULED") as EventStatus;

  if (!title || !date) throw new Error("Title and date are required.");

  const { ip, userAgent } = await getRequestMeta();

  if (id) {
    const existing = await prisma.calendarEvent.findUnique({ where: { id } });
    if (!existing || !canAccessJob(user, existing.jobId)) throw new Error("Event not found.");
    await prisma.calendarEvent.update({
      where: { id },
      data: { jobId, title, category, date: parseDateOnly(date), startTime, endTime, notes, assignedContactId, status },
    });
    await writeAudit({
      action: "CALENDAR_UPDATED",
      userId: user.id,
      email: user.email,
      jobId,
      ip,
      userAgent,
      metadata: { title, eventId: id },
    });
  } else {
    const event = await prisma.calendarEvent.create({
      data: {
        jobId,
        title,
        category,
        date: parseDateOnly(date),
        startTime,
        endTime,
        notes,
        assignedContactId,
        status,
        createdById: user.id,
      },
    });
    await writeAudit({
      action: "CALENDAR_CREATED",
      userId: user.id,
      email: user.email,
      jobId,
      ip,
      userAgent,
      metadata: { title, eventId: event.id },
    });
  }

  refresh();
}

export async function deleteEventAction(eventId: string) {
  const user = await requireUser();
  const event = await prisma.calendarEvent.findUnique({ where: { id: eventId } });
  if (!event || !canAccessJob(user, event.jobId)) throw new Error("Event not found.");
  await prisma.calendarEvent.delete({ where: { id: eventId } });
  const { ip, userAgent } = await getRequestMeta();
  await writeAudit({
    action: "CALENDAR_DELETED",
    userId: user.id,
    email: user.email,
    jobId: event.jobId,
    ip,
    userAgent,
    metadata: { title: event.title, eventId },
  });
  refresh();
}
