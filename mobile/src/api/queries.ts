/** TanStack Query hooks over /api/v1. Query keys mirror the endpoint paths. */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { CommunityHub, LibrarySong, MixtapeDetail, Mixtapes, Result, Sendable } from "@tunemate/core/api/community";
import type { Chat, IcebreakersResult, Inbox, MatchSort, Member, People } from "@tunemate/core/api/people";
import type { Crate, Me, Taste } from "@tunemate/core/api/v1";
import { get } from "./client";

export const keys = {
  me: ["me"] as const,
  people: (sort: MatchSort) => ["people", sort] as const,
  crate: ["playlists"] as const,
  taste: ["taste"] as const,
  inbox: ["connections"] as const,
  hub: ["community"] as const,
};

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: () => get<Me>("/me") });
export const usePeople = (sort: MatchSort = "score") =>
  useQuery({ queryKey: keys.people(sort), queryFn: () => get<People>(`/people?sort=${sort}`) });
export const useCrate = () => useQuery({ queryKey: keys.crate, queryFn: () => get<Crate>("/playlists") });
export const useTaste = () => useQuery({ queryKey: keys.taste, queryFn: () => get<Taste>("/taste") });
export const useInbox = () => useQuery({ queryKey: keys.inbox, queryFn: () => get<Inbox>("/connections") });
export const useHub = () => useQuery({ queryKey: keys.hub, queryFn: () => get<CommunityHub>("/community") });

export const useMember = (id: string) =>
  useQuery({ queryKey: ["member", id], queryFn: () => get<Member>(`/members/${id}`) });
export const useChat = (connectionId: string) =>
  useQuery({ queryKey: ["chat", connectionId], queryFn: () => get<Chat>(`/chats/${connectionId}`) });
export const useIcebreakers = (otherId: string, enabled: boolean) =>
  useQuery({ queryKey: ["icebreakers", otherId], enabled, queryFn: () => get<IcebreakersResult>(`/members/${otherId}/icebreakers`) });

export const useMixtapes = () => useQuery({ queryKey: ["mixtapes"], queryFn: () => get<Mixtapes>("/community/mixtapes") });
export const useMixtape = (id: string) => useQuery({ queryKey: ["mixtapes", id], queryFn: () => get<MixtapeDetail>(`/community/mixtapes/${id}`) });
export const useSendable = () => useQuery({ queryKey: ["sendable"], queryFn: () => get<{ people: Sendable[] }>("/community/sendable") });
/** Songs in your own playlists, for the picker. Keeps showing the last results while a new search loads. */
export const useLibrary = (q: string) =>
  useQuery({
    queryKey: ["library", q],
    queryFn: () => get<Result<{ songs: LibrarySong[] }>>(`/library?q=${encodeURIComponent(q)}`),
    placeholderData: (prev) => prev,
    staleTime: 60_000,
  });

/**
 * Loads every tab's data in the background once the signed-in app opens, so the first visit to each tab
 * shows content at once instead of a loading state. Uses the same keys as the hooks above, so a tab that is
 * already open shares the request. Failures are ignored here: the tab shows its own error if it still fails.
 */
export function usePrefetchTabs() {
  const qc = useQueryClient();
  useEffect(() => {
    void qc.prefetchQuery({ queryKey: keys.people("score"), queryFn: () => get<People>("/people?sort=score") });
    void qc.prefetchQuery({ queryKey: keys.hub, queryFn: () => get<CommunityHub>("/community") });
    void qc.prefetchQuery({ queryKey: keys.crate, queryFn: () => get<Crate>("/playlists") });
    void qc.prefetchQuery({ queryKey: keys.taste, queryFn: () => get<Taste>("/taste") });
    void qc.prefetchQuery({ queryKey: keys.inbox, queryFn: () => get<Inbox>("/connections") });
  }, [qc]);
}
