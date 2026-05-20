import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type FilterSection = {
  label: string;
  options: string[];
};

export function FilterBar({ sections }: { sections: FilterSection[] }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap gap-6">
          {sections.map((section) => (
            <div key={section.label} className="space-y-2">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{section.label}</p>
              <div className="flex flex-wrap gap-2">
                {section.options.map((option) => (
                  <Badge key={option} variant="default">
                    {option}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
