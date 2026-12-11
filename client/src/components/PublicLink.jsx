import { Copy, ExternalLink } from "lucide-react";
import { Button, useFeedback } from "./ui.jsx";

export function PublicLink({ slug }) {
  const { toast } = useFeedback();
  const url = `${window.location.origin}/event/${slug}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      toast("Could not copy. Select the link and copy it manually.", "error");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-2">
      <code className="min-w-0 flex-1 truncate px-1 text-sm">{url}</code>
      <Button variant="secondary" size="sm" icon={Copy} onClick={copy}>
        Copy
      </Button>
      <Button variant="secondary" size="sm" icon={ExternalLink} to={`/event/${slug}`} target="_blank">
        Open
      </Button>
    </div>
  );
}
