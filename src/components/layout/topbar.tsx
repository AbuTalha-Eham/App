"use client";

import Link from "next/link";
import { Menu, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { GlobalCommand } from "@/components/layout/global-command";

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMenu}
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="flex-1">
        <GlobalCommand />
      </div>

      <Link
        href="/assistant"
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "hidden sm:inline-flex",
        })}
      >
        <Sparkles className="h-4 w-4 text-primary" />
        Ask AI
      </Link>

      <ThemeToggle />
      <UserMenu />
    </header>
  );
}
