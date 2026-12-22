"use client";

import { useQuery } from "@tanstack/react-query";
import { getFeedPhotos, getMuralCards } from "@/actions/mural";

export function useMuralCards() {
  return useQuery({
    queryKey: ["mural"],
    queryFn: async () => {
      const res = await getMuralCards();
      if ("error" in res) throw new Error(res.error);
      return res;
    },
  });
}

export function useFeedPhotos() {
  return useQuery({
    queryKey: ["mural", "feed"],
    queryFn: async () => {
      const res = await getFeedPhotos();
      if ("error" in res) throw new Error(res.error);
      return res;
    },
  });
}
