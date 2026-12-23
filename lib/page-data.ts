import "server-only";
import { prisma } from "./db";
import { requireUser, canSeeUniversal } from "./auth";
import { getSelectedJobId, listVisibleJobs } from "./jobs";
import { UNIVERSAL_JOB } from "./constants";

export async function loadAppContext() {
  const user = await requireUser();
  const jobs = await listVisibleJobs(user, true);
  const activeJobs = jobs.filter((job) => !job.archived);
  const selectedJobId = await getSelectedJobId(user, activeJobs);
  const selectedJob = activeJobs.find((job) => job.id === selectedJobId) ?? null;
  const scopedJobIds =
    selectedJobId === UNIVERSAL_JOB ? activeJobs.map((job) => job.id) : selectedJob ? [selectedJob.id] : [];

  return {
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    },
    jobs: activeJobs.map((job) => ({
      id: job.id,
      name: job.name,
      address: job.address,
      client: job.client,
      status: job.status,
      color: job.color,
      coverPhotoUrl: job.coverPhotoUrl,
      archived: job.archived,
    })),
    allJobs: jobs.map((job) => ({
      id: job.id,
      name: job.name,
      address: job.address,
      client: job.client,
      status: job.status,
      color: job.color,
      coverPhotoUrl: job.coverPhotoUrl,
      archived: job.archived,
    })),
    selectedJobId,
    selectedJob: selectedJob
      ? {
          id: selectedJob.id,
          name: selectedJob.name,
          address: selectedJob.address,
          client: selectedJob.client,
          status: selectedJob.status,
          color: selectedJob.color,
          coverPhotoUrl: selectedJob.coverPhotoUrl,
        }
      : null,
    universal: selectedJobId === UNIVERSAL_JOB,
    scopedJobIds,
    canUniversal: canSeeUniversal(user.role),
    canManageJobs: user.role === "ADMIN" || user.role === "MANAGER",
  };
}

export async function loadCalendarData() {
  const ctx = await loadAppContext();
  const events = await prisma.calendarEvent.findMany({
    where: { jobId: { in: ctx.scopedJobIds } },
    include: {
      job: true,
      assignedContact: true,
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });
  const contacts = await prisma.contact.findMany({
    where: {
      OR: [{ companyWide: true }, { jobs: { some: { jobId: { in: ctx.scopedJobIds } } } }],
    },
    orderBy: { name: "asc" },
  });
  return {
    ...ctx,
    events: events.map((event) => ({
      id: event.id,
      jobId: event.jobId,
      jobName: event.job.name,
      jobColor: event.job.color,
      title: event.title,
      category: event.category,
      date: event.date.toISOString(),
      startTime: event.startTime,
      endTime: event.endTime,
      notes: event.notes,
      assignedContactId: event.assignedContactId,
      assignedContactName: event.assignedContact?.name ?? null,
      status: event.status,
    })),
    contacts: contacts.map((contact) => ({ id: contact.id, name: contact.name })),
  };
}

export async function loadDocumentsData(query?: string) {
  const ctx = await loadAppContext();
  const folders = await prisma.documentFolder.findMany({
    where: { jobId: { in: ctx.scopedJobIds } },
    include: { job: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  const documents = await prisma.document.findMany({
    where: {
      jobId: { in: ctx.scopedJobIds },
      ...(query
        ? {
            name: { contains: query, mode: "insensitive" },
          }
        : {}),
    },
    include: { job: true, folder: true, uploadedBy: true },
    orderBy: { createdAt: "desc" },
  });
  return {
    ...ctx,
    folders: folders.map((folder) => ({
      id: folder.id,
      jobId: folder.jobId,
      jobName: folder.job.name,
      jobColor: folder.job.color,
      name: folder.name,
      slug: folder.slug,
    })),
    documents: documents.map((doc) => ({
      id: doc.id,
      jobId: doc.jobId,
      jobName: doc.job.name,
      jobColor: doc.job.color,
      folderId: doc.folderId,
      folderName: doc.folder.name,
      name: doc.name,
      mimeType: doc.mimeType,
      size: doc.size,
      createdAt: doc.createdAt.toISOString(),
      uploader: doc.uploadedBy?.fullName ?? "Unknown",
      previewUrl: `/api/files/${doc.storageKey}`,
      downloadUrl: `/api/files/${doc.storageKey}?download=1`,
    })),
  };
}

export async function loadContactsData() {
  const ctx = await loadAppContext();
  const contacts = await prisma.contact.findMany({
    where: ctx.universal
      ? {
          OR: [{ companyWide: true }, { jobs: { some: { jobId: { in: ctx.scopedJobIds } } } }],
        }
      : {
          OR: [{ companyWide: true }, { jobs: { some: { jobId: { in: ctx.scopedJobIds } } } }],
        },
    include: { jobs: { include: { job: true } } },
    orderBy: { name: "asc" },
  });
  return {
    ...ctx,
    contacts: contacts.map((contact) => ({
      id: contact.id,
      name: contact.name,
      company: contact.company,
      trade: contact.trade,
      category: contact.category,
      phone: contact.phone,
      email: contact.email,
      notes: contact.notes,
      companyWide: contact.companyWide,
      jobs: contact.jobs.map((link) => ({
        id: link.job.id,
        name: link.job.name,
        color: link.job.color,
      })),
    })),
  };
}
