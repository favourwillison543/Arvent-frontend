"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getInbox, getUnreadCount, markAllInboxRead, markInboxItem } from "@/lib/api/inbox";
import { isFirstLoad, loadError } from "@/lib/http/queryState";

const keys = {
  all: ["inbox"] as const,
  unread: ["inbox", "unread-count"] as const,
  list: ["inbox", "list"] as const,
};

/**
 * The bell's badge. Polled (no WebSockets in this release): every minute, and
 * when the tab regains focus.
 */
export function useUnreadCount(enabled = true) {
  return useQuery({
    queryKey: keys.unread,
    queryFn: getUnreadCount,
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

/** The notification list, newest first, with read/unread actions. */
export function useInbox() {
  const queryClient = useQueryClient();

  const list = useInfiniteQuery({
    queryKey: keys.list,
    queryFn: ({ pageParam }) => getInbox({ cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: keys.all });

  const mark = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) => markInboxItem(id, read),
    onSuccess: refresh,
  });

  const markAll = useMutation({ mutationFn: markAllInboxRead, onSuccess: refresh });

  return {
    items: list.data?.pages.flatMap((page) => page.items) ?? [],
    isLoading: isFirstLoad(list),
    error: loadError(list),
    hasMore: list.hasNextPage,
    loadMore: () => void list.fetchNextPage(),
    isLoadingMore: list.isFetchingNextPage,
    markRead: (id: string, read = true) => mark.mutateAsync({ id, read }),
    markAllRead: () => markAll.mutateAsync(),
    isMarkingAll: markAll.isPending,
  };
}
