import type { LucideIcon } from "lucide-react";
import { Construction } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ComingSoonProps {
  /** Title of the page that is coming soon. */
  title: string;
  /** Optional longer description shown below the title. */
  description?: string;
  /** Optional lucide icon to display above the title. */
  icon?: LucideIcon;
}

/**
 * Placeholder page used by stub routes during scaffolding (task 0.2).
 * Real implementations will replace each route's `ComingSoon` with a
 * full-featured page component in later tasks.
 */
export function ComingSoon({
  title,
  description,
  icon: Icon = Construction,
}: ComingSoonProps) {
  return (
    <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 py-16">
      <Card className="w-full max-w-xl border-navy-700 bg-navy-900/80 text-center">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent">
            <Icon className="h-8 w-8" />
          </div>
          <CardTitle className="text-display text-3xl text-accent">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            {description ??
              "This page is under construction and will be available soon."}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
