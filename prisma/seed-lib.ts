import { PrismaClient, type EventCategory, type EventStatus, type ContactCategory } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DOCUMENT_FOLDERS } from "../lib/constants";

const prisma = new PrismaClient();

function daysFromNow(offset: number) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

async function ensureFolders(jobId: string) {
  for (const folder of DOCUMENT_FOLDERS) {
    await prisma.documentFolder.upsert({
      where: { jobId_slug: { jobId, slug: folder.slug } },
      update: { name: folder.name, sortOrder: folder.sortOrder },
      create: { jobId, ...folder },
    });
  }
}

function requireAdminCredentials() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "";
  const isProduction = process.env.NODE_ENV === "production";

  if (!adminEmail || !adminPassword) {
    throw new Error(
      isProduction
        ? "ADMIN_EMAIL and ADMIN_PASSWORD must be set in production before first-boot seed. Refusing to create an admin with a default password."
        : "ADMIN_EMAIL and ADMIN_PASSWORD must be set before first-boot seed. Refusing to create an admin with a default password.",
    );
  }

  if (adminPassword.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
  }

  return { adminEmail, adminPassword };
}

export async function runSeed() {
  const { adminEmail, adminPassword } = requireAdminCredentials();
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      fullName: "Maverick Admin",
      role: "ADMIN",
    },
  });

  const jobs = [
    {
      name: "Smith Res 1",
      slug: "smith-res-1",
      address: "1842 Harbor Isle Dr, Tampa, FL 33602",
      client: "Smith Family",
      color: "oklch(53% 0.22 27.5)",
      coverPhotoUrl: "/photos/estate-front.jpg",
    },
    {
      name: "Smith Res 2",
      slug: "smith-res-2",
      address: "77 Bayshore Blvd, Tampa, FL 33606",
      client: "Smith Family",
      color: "oklch(38% 0.11 258)",
      coverPhotoUrl: "/photos/waterfront-home.jpg",
    },
    {
      name: "Smith Res 3",
      slug: "smith-res-3",
      address: "410 Oak Ridge Ln, Odessa, FL 33556",
      client: "Smith Family",
      color: "oklch(45% 0.12 155)",
      coverPhotoUrl: "/photos/project-3.jpg",
    },
  ];

  const jobRecords = [];
  for (const job of jobs) {
    const record = await prisma.job.upsert({
      where: { slug: job.slug },
      update: {
        address: job.address,
        client: job.client,
        color: job.color,
        coverPhotoUrl: job.coverPhotoUrl,
      },
      create: { ...job, status: "ACTIVE" },
    });
    await ensureFolders(record.id);
    jobRecords.push(record);
  }

  const contacts: {
    name: string;
    company: string;
    trade: string;
    category: ContactCategory;
    phone: string;
    email: string;
    notes: string;
    companyWide: boolean;
    jobSlugs: string[];
  }[] = [
    {
      name: "Luis Ortega",
      company: "Gulf Coast Concrete",
      trade: "Concrete",
      category: "SUBCONTRACTOR",
      phone: "8135550142",
      email: "luis@gulfcoastconcrete.example",
      notes: "Foundations and flatwork. Prefers 7am pours.",
      companyWide: false,
      jobSlugs: ["smith-res-1", "smith-res-2"],
    },
    {
      name: "Priya Shah",
      company: "Bay Electric",
      trade: "Electrical",
      category: "SUBCONTRACTOR",
      phone: "8135550198",
      email: "priya@bayelectric.example",
      notes: "Rough-in and trim. Licensed EC.",
      companyWide: true,
      jobSlugs: ["smith-res-1", "smith-res-2", "smith-res-3"],
    },
    {
      name: "Hank Miller",
      company: "Miller Plumbing",
      trade: "Plumbing",
      category: "SUBCONTRACTOR",
      phone: "8135550110",
      email: "hank@millerplumbing.example",
      notes: "Underground and top-out.",
      companyWide: false,
      jobSlugs: ["smith-res-2", "smith-res-3"],
    },
    {
      name: "Alicia Gomez",
      company: "Tampa Bay Supply",
      trade: "Lumber",
      category: "SUPPLIER",
      phone: "8135550166",
      email: "orders@tampabaysupply.example",
      notes: "Framing packages and hardware.",
      companyWide: true,
      jobSlugs: [],
    },
    {
      name: "Robert Chen",
      company: "Hillsborough County",
      trade: "Building inspection",
      category: "INSPECTOR",
      phone: "8135550101",
      email: "inspections@hillsborough.example",
      notes: "Schedule inspections 24 hours ahead.",
      companyWide: true,
      jobSlugs: [],
    },
    {
      name: "Elena Vasquez",
      company: "Vasquez Studio",
      trade: "Architecture",
      category: "ARCHITECT",
      phone: "8135550177",
      email: "elena@vasquezstudio.example",
      notes: "Plan revisions and RFIs.",
      companyWide: false,
      jobSlugs: ["smith-res-1", "smith-res-3"],
    },
    {
      name: "Jordan Smith",
      company: "Smith Family",
      trade: "Owner",
      category: "CLIENT",
      phone: "8135550188",
      email: "jordan.smith@example.com",
      notes: "Primary client contact for all three residences.",
      companyWide: false,
      jobSlugs: ["smith-res-1", "smith-res-2", "smith-res-3"],
    },
    {
      name: "Marcus Hale",
      company: "Maverick Design & Construction",
      trade: "Superintendent",
      category: "INTERNAL_CREW",
      phone: "8134439030",
      email: "marcus@maverickdesignandconstruction.com",
      notes: "On-site lead.",
      companyWide: true,
      jobSlugs: [],
    },
  ];

  const contactByName: Record<string, string> = {};
  for (const contact of contacts) {
    const existing = await prisma.contact.findFirst({ where: { email: contact.email } });
    const record =
      existing ??
      (await prisma.contact.create({
        data: {
          name: contact.name,
          company: contact.company,
          trade: contact.trade,
          category: contact.category,
          phone: contact.phone,
          email: contact.email,
          notes: contact.notes,
          companyWide: contact.companyWide,
        },
      }));
    contactByName[contact.name] = record.id;
    for (const slug of contact.jobSlugs) {
      const job = jobRecords.find((item) => item.slug === slug);
      if (!job) continue;
      await prisma.contactJob.upsert({
        where: { contactId_jobId: { contactId: record.id, jobId: job.id } },
        update: {},
        create: { contactId: record.id, jobId: job.id },
      });
    }
  }

  const eventCount = await prisma.calendarEvent.count();
  if (eventCount === 0) {
    const events: {
      slug: string;
      title: string;
      category: EventCategory;
      offset: number;
      startTime: string;
      notes: string;
      contact?: string;
      status: EventStatus;
    }[] = [
      {
        slug: "smith-res-1",
        title: "Foundation inspection",
        category: "INSPECTION",
        offset: 1,
        startTime: "09:00",
        notes: "County inspector on site. Rebar and vapor barrier ready.",
        contact: "Robert Chen",
        status: "CONFIRMED",
      },
      {
        slug: "smith-res-1",
        title: "Slab pour",
        category: "CONCRETE_POUR",
        offset: 3,
        startTime: "07:00",
        notes: "Gulf Coast Concrete. Keep washout on the east pad.",
        contact: "Luis Ortega",
        status: "SCHEDULED",
      },
      {
        slug: "smith-res-1",
        title: "Truss delivery",
        category: "DELIVERY",
        offset: 8,
        startTime: "10:30",
        notes: "Coordinate crane window with the HOA.",
        contact: "Alicia Gomez",
        status: "SCHEDULED",
      },
      {
        slug: "smith-res-2",
        title: "Electrical rough-in",
        category: "SUB_SCHEDULE",
        offset: 2,
        startTime: "08:00",
        notes: "Bay Electric on site through Thursday.",
        contact: "Priya Shah",
        status: "IN_PROGRESS",
      },
      {
        slug: "smith-res-2",
        title: "Owner walkthrough",
        category: "WALKTHROUGH",
        offset: 5,
        startTime: "15:00",
        notes: "Review kitchen island location and lanai sliders.",
        contact: "Jordan Smith",
        status: "SCHEDULED",
      },
      {
        slug: "smith-res-2",
        title: "Dry-in milestone",
        category: "MILESTONE",
        offset: 12,
        startTime: "16:00",
        notes: "Roof, windows, and wrap complete.",
        status: "SCHEDULED",
      },
      {
        slug: "smith-res-3",
        title: "Plumbing top-out",
        category: "SUB_SCHEDULE",
        offset: 4,
        startTime: "08:30",
        notes: "Miller Plumbing. Confirm fixture counts.",
        contact: "Hank Miller",
        status: "SCHEDULED",
      },
      {
        slug: "smith-res-3",
        title: "Framing inspection",
        category: "INSPECTION",
        offset: 6,
        startTime: "11:00",
        notes: "Have engineered truss packet on site.",
        contact: "Robert Chen",
        status: "SCHEDULED",
      },
      {
        slug: "smith-res-3",
        title: "Window delivery",
        category: "DELIVERY",
        offset: 0,
        startTime: "13:00",
        notes: "Impact windows. Check sizes against the schedule.",
        contact: "Alicia Gomez",
        status: "CONFIRMED",
      },
    ];

    for (const event of events) {
      const job = jobRecords.find((item) => item.slug === event.slug);
      if (!job) continue;
      await prisma.calendarEvent.create({
        data: {
          jobId: job.id,
          title: event.title,
          category: event.category,
          date: daysFromNow(event.offset),
          startTime: event.startTime,
          notes: event.notes,
          assignedContactId: event.contact ? contactByName[event.contact] : undefined,
          status: event.status,
          createdById: admin.id,
        },
      });
    }
  }

  return { adminEmail };
}

export async function disconnectSeed() {
  await prisma.$disconnect();
}
