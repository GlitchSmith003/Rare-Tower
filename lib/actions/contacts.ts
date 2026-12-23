"use server";

import { revalidatePath } from "next/cache";
import type { ContactCategory } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser, canAccessJob, canManageJobs } from "@/lib/auth";

function refresh() {
  revalidatePath("/", "layout");
}

export async function saveContactAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const company = String(formData.get("company") || "").trim();
  const trade = String(formData.get("trade") || "").trim();
  const category = String(formData.get("category") || "SUBCONTRACTOR") as ContactCategory;
  const phone = String(formData.get("phone") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const notes = String(formData.get("notes") || "").trim();
  const companyWide = formData.get("companyWide") === "on" || formData.get("companyWide") === "true";
  const jobIds = formData.getAll("jobIds").map(String).filter(Boolean);

  if (!name) throw new Error("Name is required.");
  if (companyWide && !canManageJobs(user.role) && user.role !== "FIELD") {
    // field users may still add company-wide contacts they work with
  }

  for (const jobId of jobIds) {
    if (!canAccessJob(user, jobId)) throw new Error("You cannot assign a contact to that job.");
  }

  if (id) {
    await prisma.contact.update({
      where: { id },
      data: { name, company, trade, category, phone, email, notes, companyWide },
    });
    await prisma.contactJob.deleteMany({ where: { contactId: id } });
    if (jobIds.length) {
      await prisma.contactJob.createMany({
        data: jobIds.map((jobId) => ({ contactId: id, jobId })),
      });
    }
  } else {
    const contact = await prisma.contact.create({
      data: { name, company, trade, category, phone, email, notes, companyWide },
    });
    if (jobIds.length) {
      await prisma.contactJob.createMany({
        data: jobIds.map((jobId) => ({ contactId: contact.id, jobId })),
      });
    }
  }

  refresh();
}

export async function deleteContactAction(contactId: string) {
  const user = await requireUser();
  if (!canManageJobs(user.role)) throw new Error("Only admins and managers can delete contacts.");
  await prisma.contact.delete({ where: { id: contactId } });
  refresh();
}
