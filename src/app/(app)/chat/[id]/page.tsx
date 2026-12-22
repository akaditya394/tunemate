import { Chevron } from "@/components/Shelf";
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
    <div data-chat className="mx-auto -mb-16 flex max-w-[860px] h-[calc(100dvh-60px-58px-env(safe-area-inset-bottom))] flex-col pb-3 md:-mb-24 md:h-[calc(100dvh-68px)] md:pb-6">
      <header className="flex items-center gap-3 border-b border-ink py-3">
        <Link href="/connections" aria-label="All chats" className="icon-btn -ml-2">
          <Chevron back />
        </Link>
        <Link href={`/u/${other.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
          <Avatar url={other.avatar_url} name={other.display_name} seed={other.id} className="h-12 w-12 text-[18px]" />
          <div className="min-w-0">
            <h1 className="headline truncate text-[21px] group-hover:underline group-hover:underline-offset-4">{other.display_name}</h1>
            {score !== null && <p className="text-[15px] text-ink-muted">{score}% in tune</p>}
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
