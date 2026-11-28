import prisma from "../src/lib/prisma";
import { sendWelcomeEmail } from "../src/lib/email";
import { NOT_ARCHIVED_2025_WHERE } from "../src/lib/activeUsers2026";

function getArg(prefix: string): string | undefined {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : undefined;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const toArg = getArg("--to=");
  const nameArg = getArg("--name=");
  const targetArg = getArg("--target=");

  const recipients: { email: string; name: string }[] = [];
  const seen = new Set<string>();

  const addRecipient = (email: string | null | undefined, name: string) => {
    const clean = (email || "").trim().toLowerCase();
    if (!clean || !clean.includes("@")) return;
    if (clean.endsWith("@legacy.kiki.local") || clean === "admin@kiki-christmas.com") {
      return;
    }
    if (seen.has(clean)) return;
    seen.add(clean);
    recipients.push({ email: clean, name: name.trim() || "Arkadaşım" });
  };

  if (toArg) {
    addRecipient(toArg, nameArg || "Arda Meriç");
  } else if (targetArg === "2027") {
    const users = await prisma.user.findMany({
      where: { AND: [NOT_ARCHIVED_2025_WHERE, { isAdmin: false }] },
      select: { email: true, name: true },
    });
    for (const u of users) addRecipient(u.email, u.name);
  } else if (targetArg === "all") {
    const active = await prisma.user.findMany({
      where: { AND: [NOT_ARCHIVED_2025_WHERE, { isAdmin: false }] },
      select: { email: true, name: true },
    });
    for (const u of active) addRecipient(u.email, u.name);

    const archived = await prisma.user.findMany({
      where: { archived2025: true, isAdmin: false },
      select: { legacy2025Email: true, name: true },
    });
    for (const u of archived) addRecipient(u.legacy2025Email, u.name);
  } else {
    console.error(
      "Usage:\n  npx tsx --env-file=.env prisma/send-welcome-emails.ts --to=email@example.com --name=\"Name\"\n  npx tsx --env-file=.env prisma/send-welcome-emails.ts --target=2027\n  npx tsx --env-file=.env prisma/send-welcome-emails.ts --target=all"
    );
    process.exit(1);
  }

  console.log(`Sending KIKI '27 welcome email to ${recipients.length} recipient(s)...`);

  let sent = 0;
  let failed = 0;

  for (const r of recipients) {
    const res = await sendWelcomeEmail({ to: r.email, name: r.name });
    if (res.ok) {
      sent += 1;
      console.log(
        `✓ Sent to ${r.email} (theme: ${res.themeName || "default"}, id: ${res.id || "ok"})`
      );
    } else {
      failed += 1;
      console.error(`✗ Failed for ${r.email}: ${res.error}`);
    }
    if (recipients.length > 1) {
      await sleep(650);
    }
  }

  console.log(`Done. Sent: ${sent}, Failed: ${failed}`);
  if (failed > 0 && sent === 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error("Send script error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
