"use client";

import { createContext, useContext } from "react";

export type Profile = {
  id: string;
  role: string;
  full_name: string | null;
  username: string | null;
  bio: string | null;
  suspended?: boolean;
  avatar_url: string | null;
};

type ProfileContextValue = {
  profile: Profile;
  email: string;
  setProfile: (p: Profile) => void;
};

export const ProfileContext = createContext<ProfileContextValue | null>(null);

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) throw new Error("useProfile must be used inside the app layout");
  return value;
}