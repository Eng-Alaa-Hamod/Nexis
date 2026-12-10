import { useState } from "react";
import { Copy, Share2, X } from "lucide-react";
import { toast } from "react-toastify";
import {
  FacebookIcon,
  FacebookShareButton,
  TelegramIcon,
  TelegramShareButton,
  WhatsappIcon,
  WhatsappShareButton,
  XIcon,
  XShareButton,
} from "react-share";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

export default function ShareButton({
  url,
  title = "Check this out on Nexis",
  ariaLabel = "Share",
  className = "inline-flex h-9 items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold text-foreground transition hover:bg-muted",
  children,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpenChange = (open) => {
    setIsOpen(open);
  };

  const copyLink = async () => {
    if (!navigator.clipboard?.writeText) {
      toast.error("Copying links is not supported in this browser.");
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied.");
    } catch {
      toast.error("Unable to copy the link.");
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        className={className}
        onClick={(event) => {
          event.stopPropagation();
          setIsOpen(true);
        }}
      >
        {children ?? (
          <>
            <Share2 className="size-4" />
            Share
          </>
        )}
      </button>

      <Drawer open={isOpen} onOpenChange={handleOpenChange}>
        <DrawerContent className="mx-auto w-full max-w-md border bg-background px-4 pb-6">
          <DrawerHeader className="text-left">
            <div className="flex items-center justify-between">
              <DrawerTitle>Share</DrawerTitle>
              <DrawerClose
                aria-label="Close share options"
                className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" />
              </DrawerClose>
            </div>
            <DrawerDescription>
              Share this link with your friends.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-4 gap-2 mt-2">
            <div className="flex flex-col items-center gap-2">
              <FacebookShareButton url={url} hashtag="#Nexis" aria-label="Share on Facebook">
                <FacebookIcon size={44} round />
              </FacebookShareButton>
              <span className="text-xs text-muted-foreground">Facebook</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <WhatsappShareButton url={url} message={title} aria-label="Share on WhatsApp">
                <WhatsappIcon size={44} round />
              </WhatsappShareButton>
              <span className="text-xs text-muted-foreground">WhatsApp</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <TelegramShareButton url={url} text={title} aria-label="Share on Telegram">
                <TelegramIcon size={44} round />
              </TelegramShareButton>
              <span className="text-xs text-muted-foreground">Telegram</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <XShareButton url={url} text={title} aria-label="Share on X">
                <XIcon size={44} round />
              </XShareButton>
              <span className="text-xs text-muted-foreground">X</span>
            </div>
          </div>

          <button
            type="button"
            onClick={copyLink}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors hover:bg-muted"
          >
            <Copy className="size-4" />
            Copy link
          </button>
        </DrawerContent>
      </Drawer>
    </>
  );
}
