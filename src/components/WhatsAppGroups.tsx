import { MessageCircle } from "lucide-react";
import { SHOW_WHATSAPP_PUBLICLY, WHATSAPP_GROUPS } from "../lib/community";

/** Buttons to join the members' WhatsApp groups (home page). */
export function WhatsAppButtons() {
  if (!SHOW_WHATSAPP_PUBLICLY || WHATSAPP_GROUPS.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-navy-900">Join a members' WhatsApp group</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        {WHATSAPP_GROUPS.map((g) => (
          <a
            key={g.url}
            href={g.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn rounded-full bg-[#1a7f45] py-3 text-white no-underline hover:bg-[#156b3a]"
          >
            <MessageCircle className="size-5" aria-hidden="true" />
            {g.name}
          </a>
        ))}
      </div>
      {WHATSAPP_GROUPS.length > 1 && <p className="text-[13px] text-muted">Both are for MSAK members — if one is full, join the other.</p>}
    </div>
  );
}

/** Text links for the footer. */
export function WhatsAppFooterLinks() {
  if (!SHOW_WHATSAPP_PUBLICLY || WHATSAPP_GROUPS.length === 0) return null;
  return (
    <>
      {WHATSAPP_GROUPS.map((g) => (
        <li key={g.url}>
          <a href={g.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-navy-100">
            <MessageCircle className="size-4 text-[#4cc47f]" aria-hidden="true" />
            WhatsApp: {g.name.replace("MSAK Members · ", "")}
          </a>
        </li>
      ))}
    </>
  );
}
