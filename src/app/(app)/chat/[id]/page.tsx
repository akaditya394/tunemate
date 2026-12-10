import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@tunemate/core/validate";
import { Avatar } from "@/components/Art";
import { SafetyMenu } from "@/components/SafetyMenu";
import { ChatRoom, type ChatMessage } from "./ChatRoom";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase, user } = await requireUser();

  const { data: conn } = await supabase
    .from("connections")
    .select("id, requester_id, addressee_id, status")
    .eq("id", id)
    .maybeSingle();
  if (!conn || conn.status !== "accepted") notFound();

  const otherId = conn.requester_id === user.id ? conn.addressee_id : conn.requester_id;
  const [{ data: other }, { data: messages }, { data: match }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, avatar_url").eq("id", otherId).maybeSingle(),
    supabase
      .from("messages")
      .select("id, connection_id, sender_id, body, preview, created_at")
      .eq("connection_id", id)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("matches").select("score").eq("user_id", user.id).eq("other_id", otherId).maybeSingle(),
  ]);
  if (!other) notFound();

  return (
    <div className="flex h-[calc(100dvh-12rem)] flex-col md:h-[calc(100dvh-5.5rem)]">
      <header className="flex items-center gap-3 border-b-[1.5px] border-ink pb-3">
        <Link href="/connections" className="font-mono text-lg text-ink-muted hover:text-riso-red" aria-label="Back to chats">
          ←
        </Link>
        <Link href={`/u/${other.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
          <Avatar url={other.avatar_url} name={other.display_name} seed={other.id} className="h-11 w-11" />
          <div className="min-w-0">
            <h1 className="headline truncate text-[28px] group-hover:text-riso-red">{other.display_name}</h1>
            {match && <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-riso-red">{match.score}% in tune</div>}
          </div>
        </Link>
        <SafetyMenu otherId={other.id} otherName={other.display_name} connectionId={id} />
      </header>
      <ChatRoom
        connectionId={id}
        me={user.id}
        otherId={other.id}
        otherName={other.display_name}
        initial={((messages ?? []) as ChatMessage[]).reverse()}
      />
    </div>
  );
}
