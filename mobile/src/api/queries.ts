/** TanStack Query hooks over /api/v1. Query keys mirror the endpoint paths. */
import { useQuery } from "@tanstack/react-query";
import type { CommunityHub } from "@tunemate/core/api/community";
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
