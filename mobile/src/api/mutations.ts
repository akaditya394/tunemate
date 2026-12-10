/** Writes over /api/v1. Each refreshes the reads it changes, so every tab stays in step. */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ActionResult, ConnectInput, ReportInput, RespondInput, SendMessageResult } from "@tunemate/core/api/people";
import type { AddPlaylistsResult } from "@tunemate/core/api/v1";
import { api } from "./client";

/** Services answer 200 { ok: false, error } only via 400s here (see outcome()), so a resolved call succeeded. */
function useWrite<I, O>(fn: (input: I) => Promise<O>, invalidate: (input: I) => readonly (readonly unknown[])[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (_d, input) => Promise.all(invalidate(input).map((queryKey) => qc.invalidateQueries({ queryKey }))),
  });
}

// Taste, matches and the hub all follow the crate.
const CRATE_DEPENDENTS = [["playlists"], ["taste"], ["people"], ["community"], ["me"]] as const;

export const useAddPlaylists = () => useWrite((links: string) => api<AddPlaylistsResult>("POST", "/playlists", { links }), () => CRATE_DEPENDENTS);
export const useSetPlaylistHidden = () =>
  useWrite(({ id, hidden }: { id: string; hidden: boolean }) => api<void>("PATCH", `/playlists/${id}`, { hidden }), () => CRATE_DEPENDENTS);
export const useRefreshPlaylist = () => useWrite((id: string) => api<void>("POST", `/playlists/${id}/refresh`), () => CRATE_DEPENDENTS);
export const useRemovePlaylist = () => useWrite((id: string) => api<void>("DELETE", `/playlists/${id}`), () => CRATE_DEPENDENTS);

const SOCIAL = [["people"], ["connections"], ["member"]] as const;
export const useConnect = () => useWrite((input: ConnectInput) => api<ActionResult>("POST", "/connections", input), () => SOCIAL);
export const useRespond = () =>
  useWrite(({ connectionId, ...input }: RespondInput & { connectionId: string }) => api<ActionResult>("POST", `/connections/${connectionId}/respond`, input), () => SOCIAL);
export const useDiscovery = () =>
  useWrite(({ otherId, action }: { otherId: string; action: "interested" | "skip" }) => api<ActionResult>("POST", `/discoveries/${otherId}`, { action }), () => SOCIAL);
export const useBlock = () => useWrite((otherId: string) => api<ActionResult>("POST", "/blocks", { otherId }), () => [...SOCIAL, ["chat"]]);
export const useReport = () => useWrite((input: ReportInput) => api<ActionResult>("POST", "/reports", input), () => []);
export const useSendMessage = () =>
  useWrite(({ connectionId, body }: { connectionId: string; body: string }) => api<SendMessageResult>("POST", `/chats/${connectionId}/messages`, { body }), () => [["connections"]]);
export const useSendIcebreaker = () =>
  useWrite(({ otherId, key }: { otherId: string; key: string }) => api<ActionResult>("POST", `/members/${otherId}/icebreakers`, { key }), () => [["connections"], ["chat"]]);
