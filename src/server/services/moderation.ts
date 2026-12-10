/** The moderation queue (admins only), shared by the website and /api/v1. Acting on reports lives in ./community. */
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdmin, loadAuthors } from "@/lib/community/server";
import { toAuthors, type ModerationQueue, type ModerationReport, type PersonReport, type ReportTarget } from "@tunemate/core/api/community";
import type { Ctx } from "../context";

const TABLE: Record<ReportTarget, { table: string; columns: string }> = {
  hot_take: { table: "hot_takes", columns: "id, user_id, body" },
  hot_take_comment: { table: "hot_take_comments", columns: "id, user_id, body, take_id" },
  song_of_day: { table: "song_of_day", columns: "id, user_id, title, artist, note, day" },
  challenge_submission: { table: "challenge_submissions", columns: "id, user_id, challenge_id" },
  submission_comment: { table: "submission_comments", columns: "id, user_id, body" },
};

type Row = { id: string; user_id: string; body?: string; take_id?: string; title?: string; artist?: string; note?: string | null; day?: string; challenge_id?: string };

function describe(type: ReportTarget, r: Row): string {
  if (type === "song_of_day") return `${r.title} by ${r.artist}${r.note ? ` — “${r.note}”` : ""}`;
  if (type === "challenge_submission") return "A 5-song entry";
  return r.body ?? "";
}

/** Open reports with what was reported. Null for anyone who isn't an admin. */
export async function getModerationQueue({ supabase, user }: Ctx): Promise<ModerationQueue | null> {
  if (!(await isAdmin(supabase, user.id))) return null;
  const { data: reports } = await supabase
    .from("content_reports")
    .select("id, reporter_id, target_type, target_id, reason, details, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<Omit<ModerationReport, "item">[]>();
  const list = reports ?? [];

  // Load each reported item (admins only, server side) to show what was reported. Only the columns shown.
  const admin = createAdminClient();
  const items = new Map<string, Row>();
  for (const [type, cfg] of Object.entries(TABLE) as [ReportTarget, (typeof TABLE)[ReportTarget]][]) {
    const ids = list.filter((r) => r.target_type === type).map((r) => r.target_id);
    if (!ids.length) continue;
    const { data } = await admin.from(cfg.table).select(cfg.columns).in("id", ids).returns<Row[]>();
    (data ?? []).forEach((row) => items.set(`${type}:${row.id}`, row));
  }
  // Reports about people: the reports table has no admin policy, so read it server side after the admin check.
  const { data: people } = await admin
    .from("reports")
    .select("id, reporter_id, reported_id, reason, details, connection_id, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<PersonReport[]>();

  const authors = await loadAuthors(user.id, [
    ...list.map((r) => r.reporter_id),
    ...[...items.values()].map((r) => r.user_id),
    ...(people ?? []).flatMap((p) => [p.reporter_id, p.reported_id]),
  ]);
  return {
    reports: list.map((r) => {
      const row = items.get(`${r.target_type}:${r.target_id}`);
      return {
        ...r,
        item: row
          ? {
              user_id: row.user_id,
              text: describe(r.target_type, row),
              link: { type: r.target_type, id: row.id, take_id: row.take_id, day: row.day, challenge_id: row.challenge_id },
            }
          : null,
      };
    }),
    people: people ?? [],
    authors: toAuthors(authors),
  };
}

/** Close a report about a person: resolved (you acted on it) or dismissed (nothing to do). */
export async function settlePersonReport({ supabase, user }: Ctx, reportId: string, action: "resolve" | "dismiss"): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(reportId) || !["resolve", "dismiss"].includes(action)) return { ok: false, error: "Invalid action." };
  if (!(await isAdmin(supabase, user.id))) return { ok: false, error: "Admins only." };
  const { error } = await createAdminClient()
    .from("reports")
    .update({ status: action === "resolve" ? "resolved" : "dismissed", resolved_at: new Date().toISOString(), resolved_by: user.id })
    .eq("id", reportId)
    .eq("status", "open");
  return error ? { ok: false, error: "Couldn't update the report." } : { ok: true };
}
