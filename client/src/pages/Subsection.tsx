import { useTests } from "@/hooks/use-content";
import { Link, useRoute } from "wouter";
import { ArrowLeft, PlayCircle, FileText, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Subsection() {
  const [, params] = useRoute("/subsection/:id");
  const subsectionId = parseInt(params?.id || "0");
  const { data: tests, isLoading } = useTests(subsectionId);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold font-display">Select a Test</h1>
          <p className="text-muted-foreground text-sm">Choose a test to begin your assessment</p>
        </div>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
        ) : tests?.length === 0 ? (
          <div className="text-center py-12 bg-muted/30 rounded-2xl border border-dashed border-border">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-bold">No Tests Available</h3>
            <p className="text-muted-foreground">Tests for this section will be uploaded soon.</p>
          </div>
        ) : (
          tests?.map((test) => (
            <Card key={test.id} className="hover:shadow-lg transition-all duration-300 hover:border-primary/50 group overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                      {test.name}
                    </h3>
                    <Badge variant={test.isPublished ? "default" : "secondary"} className="text-[10px] h-5">
                      {test.isPublished ? "LIVE" : "DRAFT"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {test.createdAt ? format(new Date(test.createdAt), "MMM d, yyyy") : "N/A"}
                    </span>
                    <span className="flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      180 Questions
                    </span>
                  </div>
                </div>
                
                <Link href={`/test/${test.id}`}>
                  <Button disabled={!test.isPublished} className="w-full sm:w-auto gap-2 bg-gradient-to-r from-primary to-primary/90 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30">
                    {test.isPublished ? "Start Test" : "Coming Soon"}
                    <PlayCircle className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
