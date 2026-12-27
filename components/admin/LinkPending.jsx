"use client";

import { useLinkStatus } from "next/link";

/** Inside a link: tells the styles that its page is on the way, so the table it sorts can dim. */
export default function LinkPending() {
  return <span data-pending={useLinkStatus().pending} hidden />;
}
