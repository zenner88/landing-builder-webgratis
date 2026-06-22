import type { Metadata } from "next";
import { MediaClient } from "./media-client";

export const metadata: Metadata = {
  title: "Media | Landing Builder",
};

export default function MediaPage() {
  return <MediaClient />;
}
