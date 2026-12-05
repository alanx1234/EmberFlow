import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forward model",
  description:
    "See the rotation period distribution EmberFlow predicts for an M dwarf of a given age and mass.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
