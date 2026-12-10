import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@tunemate/core/validate";
import { Avatar } from "@/components/Art";
import { SafetyMenu } from "@/components/SafetyMenu";
import { getChat } from "@/server/services/social";
import { ChatRoom } from "./ChatRoom";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const chat = await getChat(await requireUser(), id);
  if (!chat) notFound();
  const { other, score } = chat;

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
            {score !== null && <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-riso-red">{score}% in tune</div>}
          </div>
        </Link>
        <SafetyMenu otherId={other.id} otherName={other.display_name} connectionId={id} />
      </header>
      <ChatRoom
        connectionId={id}
        me={chat.me}
        otherId={other.id}
        otherName={other.display_name}
        initial={chat.messages}
      />
    </div>
  );
}
