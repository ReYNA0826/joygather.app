import { useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { profileQuery } from "./profile";

export function useAppUser() {
  const { user } = useRouteContext({ from: "/app" });
  const profile = useQuery(profileQuery(user.id));
  return { user, profile };
}
