import { useAuth } from "@/hooks/use-auth";
import { useSections, useCreateTest } from "@/hooks/use-content";
import { redirectToLogin } from "@/lib/auth-utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UploadCloud, FileText, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { insertTestSchema } from "@shared/schema";

export default function AdminDashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { data: sections } = useSections();
  const createTest = useCreateTest();
  const { toast } = useToast();
  
  // State to track selected section to filter subsections
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");

  const form = useForm<z.infer<typeof insertTestSchema>>({
    resolver: zodResolver(insertTestSchema),
    defaultValues: {
      name: "",
      subsectionId: 0,
      isPublished: true // Default to published for simplicity
    }
  });

  // Auth Guard
  if (!isLoading && !isAuthenticated) {
    redirectToLogin();
    return null;
  }
  
  // Ideally verify admin role here
  // if (user?.id !== 'admin') ...

  const onSubmit = (data: z.infer<typeof insertTestSchema>) => {
    // In a real app, here we would upload files first, get URLs, then create test
    // For this prototype, we simulate upload success and just create the test record
    
    toast({
      title: "Uploading Files...",
      description: "Processing question PDF and answer key...",
    });

    // Simulate delay
    setTimeout(() => {
      createTest.mutate(data, {
        onSuccess: () => {
          toast({
            title: "Success",
            description: "Test created successfully.",
            variant: "default"
          });
          form.reset();
        },
        onError: (err) => {
          toast({
            title: "Error",
            description: err.message,
            variant: "destructive"
          });
        }
      });
    }, 1500);
  };

  const selectedSection = sections?.find(s => s.id.toString() === selectedSectionId);

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">Add new tests and manage content.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create New Test</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <div className="space-y-2">
                <FormLabel>Select Section</FormLabel>
                <Select onValueChange={setSelectedSectionId} value={selectedSectionId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a section (e.g. NEET 2026)" />
                  </SelectTrigger>
                  <SelectContent>
                    {sections?.map((section) => (
                      <SelectItem key={section.id} value={section.id.toString()}>
                        {section.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <FormField
                control={form.control}
                name="subsectionId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Subsection</FormLabel>
                    <Select 
                      disabled={!selectedSectionId} 
                      onValueChange={(val) => field.onChange(parseInt(val))}
                      value={field.value ? field.value.toString() : ""}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose subsection (e.g. Physics Wallah)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {selectedSection?.subsections?.map((sub) => (
                          <SelectItem key={sub.id} value={sub.id.toString()}>
                            {sub.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Test Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Mock Test 1 - Full Syllabus" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:bg-muted/30 transition-colors cursor-pointer group">
                  <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                    <FileText className="w-6 h-6" />
                  </div>
                  <h4 className="font-semibold text-sm">Question Paper (PDF)</h4>
                  <p className="text-xs text-muted-foreground mt-1">Drag & drop or click to upload</p>
                  <input type="file" className="hidden" accept=".pdf" />
                </div>

                <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:bg-muted/30 transition-colors cursor-pointer group">
                  <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="font-semibold text-sm">Answer Key (Image)</h4>
                  <p className="text-xs text-muted-foreground mt-1">Upload image with format 1-a, 2-b...</p>
                  <input type="file" className="hidden" accept="image/*" />
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={createTest.isPending}>
                {createTest.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Test...
                  </>
                ) : (
                  <>
                    <UploadCloud className="mr-2 h-4 w-4" />
                    Create Test
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
