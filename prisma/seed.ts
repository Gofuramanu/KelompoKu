import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function relativeLocalDate(
  daysOffset: number,
  hour: number,
  minute: number
): Date {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysOffset,
    hour,
    minute,
    0,
    0
  );
}

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  await prisma.$transaction([
    prisma.activityLog.deleteMany(),
    prisma.subTask.deleteMany(),
    prisma.projectMember.deleteMany(),
    prisma.project.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const raka = await prisma.user.create({
    data: {
      name: "Raka Pratama",
      email: "raka.240511@student.uny.ac.id",
      nim: "24051130088",
      passwordHash,
      avatarColor: "#1A73E8",
      initials: "R",
    },
  });

  const dina = await prisma.user.create({
    data: {
      name: "Dina Maharani",
      email: "dina.240511@student.uny.ac.id",
      nim: "24051130093",
      passwordHash,
      avatarColor: "#1E8E3E",
      initials: "D",
    },
  });

  const budi = await prisma.user.create({
    data: {
      name: "Budi Santoso",
      email: "budi.240511@student.uny.ac.id",
      nim: "24051130097",
      passwordHash,
      avatarColor: "#E37400",
      initials: "B",
    },
  });

  const siti = await prisma.user.create({
    data: {
      name: "Siti Rahmawati",
      email: "siti.240511@student.uny.ac.id",
      nim: "24051130103",
      passwordHash,
      avatarColor: "#007B83",
      initials: "S",
    },
  });

  await prisma.user.create({
    data: {
      name: "Andi Wijaya",
      email: "andi.240511@student.uny.ac.id",
      nim: "24051130110",
      passwordHash,
      avatarColor: "#8E24AA",
      initials: "A",
    },
  });

  // Project 1: Active - INF60242 - Laporan Akhir IMK
  const projectImk = await prisma.project.create({
    data: {
      title: "INF60242 - Laporan Akhir IMK",
      subtitle: "Kelompok 3 • Semester 5 Teknologi Informasi",
      courseCode: "INF60242",
      joinCode: "IMK-K3-2026",
      bannerColor: "#1967D2",
      mainDeadline: relativeLocalDate(1, 23, 59),
      archived: false,
      members: {
        create: [
          { userId: raka.id, role: "LEADER" },
          { userId: dina.id, role: "MEMBER" },
          { userId: budi.id, role: "MEMBER" },
          { userId: siti.id, role: "MEMBER" },
        ],
      },
      subTasks: {
        create: [
          {
            title: "Buat Slide Presentasi Pitch 7 Menit",
            status: "TODO",
            hasBlocker: false,
            dueDate: relativeLocalDate(0, 21, 0),
            assigneeId: null,
          },
          {
            title: "Susun Bab 3 Metodologi & Transkrip",
            status: "IN_PROGRESS",
            hasBlocker: true,
            blockerNote: "Menunggu lampiran bukti wawancara P2",
            docUrl: "https://docs.google.com/document/d/imk-bab3-kel3",
            dueDate: relativeLocalDate(1, 18, 0),
            assigneeId: raka.id,
          },
          {
            title: "Finalisasi Matriks Traceability v1",
            status: "REVIEW_OR_BLOCKED",
            hasBlocker: false,
            blockerNote: "Menunggu cek koordinator (draf v1 selesai)",
            docUrl: "https://docs.google.com/spreadsheets/d/imk-traceability",
            dueDate: relativeLocalDate(2, 20, 0),
            assigneeId: budi.id,
          },
          {
            title: "Review Checklist Kelengkapan Gate 3B",
            status: "TODO",
            hasBlocker: false,
            dueDate: relativeLocalDate(3, 23, 59),
            assigneeId: dina.id,
          },
          {
            title: "Rekap Evidence Log Wawancara P1-P3",
            status: "DONE",
            hasBlocker: false,
            docUrl: "https://drive.google.com/file/d/evidence-log-p1-p3",
            dueDate: relativeLocalDate(-1, 17, 0),
            assigneeId: dina.id,
          },
          {
            title: "Transkrip Wawancara Pengguna P1-P3",
            status: "DONE",
            hasBlocker: false,
            docUrl: "https://docs.google.com/document/d/transkrip-p1-p3",
            dueDate: relativeLocalDate(-2, 15, 0),
            assigneeId: raka.id,
          },
        ],
      },
      activities: {
        create: [
          {
            actorId: dina.id,
            actionType: "TASK_COMPLETED",
            message:
              'Dina Maharani menandai "Rekap Evidence Log Wawancara P1-P3" sebagai Selesai Final',
            createdAt: relativeLocalDate(-1, 16, 40),
          },
          {
            actorId: budi.id,
            actionType: "STATUS_CHANGED",
            message:
              'Budi Santoso mengubah status "Finalisasi Matriks Traceability v1" menjadi Butuh Dicek / Kendala',
            createdAt: relativeLocalDate(0, 10, 15),
          },
          {
            actorId: raka.id,
            actionType: "TASK_CREATED",
            message:
              'Raka Pratama menambahkan sub-tugas "Buat Slide Presentasi Pitch 7 Menit" (Belum Ada PIC)',
            createdAt: relativeLocalDate(0, 13, 30),
          },
          {
            actorId: raka.id,
            actionType: "BLOCKER_REPORTED",
            message:
              'Raka Pratama melaporkan kendala pada "Susun Bab 3 Metodologi & Transkrip": Menunggu lampiran bukti wawancara P2',
            createdAt: relativeLocalDate(0, 15, 10),
          },
        ],
      },
    },
  });

  // Project 2: Active - Kelompok Aplikasi Web
  await prisma.project.create({
    data: {
      title: "Kelompok Aplikasi Web",
      subtitle: "Kelompok 2 • Koord: Dina",
      courseCode: "INF60218",
      joinCode: "WEB-K2-2026",
      bannerColor: "#007B83",
      mainDeadline: relativeLocalDate(4, 19, 0),
      archived: false,
      members: {
        create: [
          { userId: dina.id, role: "LEADER" },
          { userId: raka.id, role: "MEMBER" },
          { userId: budi.id, role: "MEMBER" },
          { userId: siti.id, role: "MEMBER" },
        ],
      },
      subTasks: {
        create: [
          {
            title: "Setup Skema Database & API Auth",
            status: "DONE",
            hasBlocker: false,
            docUrl: "https://github.com/kel2-web/auth-schema",
            dueDate: relativeLocalDate(-3, 20, 0),
            assigneeId: dina.id,
          },
          {
            title: "Implementasi Halaman Dashboard & Routing",
            status: "DONE",
            hasBlocker: false,
            dueDate: relativeLocalDate(-2, 18, 0),
            assigneeId: budi.id,
          },
          {
            title: "Desain Komponen Tabel & Filter Responsif",
            status: "DONE",
            hasBlocker: false,
            dueDate: relativeLocalDate(-1, 21, 0),
            assigneeId: siti.id,
          },
          {
            title: "Integrasi Form Validasi & Error Toast",
            status: "DONE",
            hasBlocker: false,
            dueDate: relativeLocalDate(0, 16, 0),
            assigneeId: dina.id,
          },
          {
            title: "Integrasi Endpoint Export CSV & Testing",
            status: "IN_PROGRESS",
            hasBlocker: false,
            dueDate: relativeLocalDate(2, 19, 0),
            assigneeId: raka.id,
          },
        ],
      },
      activities: {
        create: [
          {
            actorId: dina.id,
            actionType: "TASK_COMPLETED",
            message:
              'Dina Maharani menandai "Integrasi Form Validasi & Error Toast" sebagai Selesai Final',
            createdAt: relativeLocalDate(0, 14, 20),
          },
        ],
      },
    },
  });

  // Project 3: Active - Tugas PBL MSI
  await prisma.project.create({
    data: {
      title: "Tugas PBL MSI",
      subtitle: "Kelompok 4 • Koord: Budi",
      courseCode: "INF60230",
      joinCode: "MSI-K4-2026",
      bannerColor: "#137333",
      mainDeadline: relativeLocalDate(6, 23, 59),
      archived: false,
      members: {
        create: [
          { userId: budi.id, role: "LEADER" },
          { userId: raka.id, role: "MEMBER" },
          { userId: dina.id, role: "MEMBER" },
          { userId: siti.id, role: "MEMBER" },
        ],
      },
      subTasks: {
        create: [
          {
            title: "Pemetaan Proses Bisnis As-Is",
            status: "DONE",
            hasBlocker: false,
            dueDate: relativeLocalDate(-2, 17, 0),
            assigneeId: budi.id,
          },
          {
            title: "Analisis Kebutuhan Fungsional Sistem",
            status: "DONE",
            hasBlocker: false,
            dueDate: relativeLocalDate(-1, 19, 0),
            assigneeId: dina.id,
          },
          {
            title: "Penyusunan Diagram BPMN To-Be",
            status: "IN_PROGRESS",
            hasBlocker: true,
            blockerNote:
              "Menunggu konfirmasi aktor persetujuan dari studi kasus",
            dueDate: relativeLocalDate(3, 20, 0),
            assigneeId: siti.id,
          },
          {
            title: "Perhitungan ROI & Analisis Risiko",
            status: "TODO",
            hasBlocker: false,
            dueDate: relativeLocalDate(5, 22, 0),
            assigneeId: raka.id,
          },
        ],
      },
      activities: {
        create: [
          {
            actorId: siti.id,
            actionType: "BLOCKER_REPORTED",
            message:
              'Siti Rahmawati melaporkan kendala pada "Penyusunan Diagram BPMN To-Be": Menunggu konfirmasi aktor persetujuan dari studi kasus',
            createdAt: relativeLocalDate(0, 11, 5),
          },
        ],
      },
    },
  });

  // Project 4: Archived - Rekayasa Perangkat Lunak - K
  await prisma.project.create({
    data: {
      title: "Rekayasa Perangkat Lunak - K",
      subtitle: "Kelompok 3 • Semester 5",
      courseCode: "INF60211",
      joinCode: "RPL-K3-2025",
      bannerColor: "#3C4043",
      mainDeadline: relativeLocalDate(-14, 23, 59),
      archived: true,
      members: {
        create: [
          { userId: raka.id, role: "LEADER" },
          { userId: dina.id, role: "MEMBER" },
          { userId: budi.id, role: "MEMBER" },
        ],
      },
      subTasks: {
        create: [
          {
            title: "Dokumen SRS & Use Case Diagram",
            status: "DONE",
            hasBlocker: false,
            docUrl: "https://docs.google.com/document/d/rpl-srs-kel3",
            dueDate: relativeLocalDate(-16, 18, 0),
            assigneeId: raka.id,
          },
          {
            title: "Laporan Pengujian Black-Box & UAT",
            status: "DONE",
            hasBlocker: false,
            docUrl: "https://docs.google.com/document/d/rpl-uat-kel3",
            dueDate: relativeLocalDate(-15, 20, 0),
            assigneeId: dina.id,
          },
        ],
      },
      activities: {
        create: [
          {
            actorId: raka.id,
            actionType: "PROJECT_ARCHIVED",
            message:
              'Raka Pratama mengarsipkan proyek "Rekayasa Perangkat Lunak - K"',
            createdAt: relativeLocalDate(-14, 22, 0),
          },
        ],
      },
    },
  });

  const userCount = await prisma.user.count();
  const projectCount = await prisma.project.count();
  const memberCount = await prisma.projectMember.count();
  const taskCount = await prisma.subTask.count();
  const activityCount = await prisma.activityLog.count();

  console.log(
    `Seeded: ${userCount} users, ${projectCount} projects (primary: ${projectImk.joinCode}), ${memberCount} memberships, ${taskCount} subtasks, ${activityCount} activities.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
