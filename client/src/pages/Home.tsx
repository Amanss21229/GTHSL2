import { useSections } from "@/hooks/use-content";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Trophy, Clock, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { data: sections, isLoading, error } = useSections();

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
        <h2 className="text-2xl font-bold text-destructive mb-2">Something went wrong</h2>
        <p className="text-muted-foreground">Could not load test series data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative text-center py-20 md:py-32 overflow-hidden rounded-3xl bg-gradient-to-br from-background via-secondary/30 to-background border border-border/50 shadow-2xl shadow-black/5">
        
        {/* Abstract shapes for background */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none" />

        <div className="relative z-10 space-y-6 max-w-4xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <Badge variant="outline" className="mb-4 px-4 py-1 text-sm bg-background/50 backdrop-blur border-primary/20 text-primary">
              <Star className="w-3 h-3 mr-1 fill-primary" /> #1 Platform for NEET & JEE
            </Badge>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-extrabold tracking-tight text-3d text-foreground mb-4">
              Welcome to <br />
              <span className="text-gradient">Neet Jee Global Test Series</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Experience the most realistic computer-based testing platform designed to elevate your preparation for 2026.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Test Series Sections */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        {isLoading ? (
          <>
            <Skeleton className="h-[400px] w-full rounded-3xl" />
            <Skeleton className="h-[400px] w-full rounded-3xl" />
          </>
        ) : (
          sections?.map((section, index) => (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.2, duration: 0.5 }}
              className="group relative flex flex-col"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 rounded-3xl transform group-hover:scale-[1.02] transition-transform duration-300 pointer-events-none" />
              
              <div className="relative glass-card rounded-3xl p-8 h-full flex flex-col border border-border/50 hover:border-primary/30 transition-colors">
                <div className="flex items-center justify-between mb-8">
                  <div className={`p-3 rounded-2xl ${index === 0 ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'}`}>
                    <Trophy className="w-8 h-8" />
                  </div>
                  <Badge variant="secondary" className="font-mono text-xs tracking-wider uppercase">
                    2026 Batch
                  </Badge>
                </div>

                <h2 className="text-3xl font-display font-bold mb-4 group-hover:text-primary transition-colors">
                  {section.name}
                </h2>
                
                <p className="text-muted-foreground mb-8">
                  Comprehensive test series covering all subjects with detailed analytics and performance tracking.
                </p>

                <div className="mt-auto bg-background/50 rounded-2xl p-4 border border-border/30 backdrop-blur-sm">
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center">
                    <BookOpen className="w-4 h-4 mr-2 text-primary" />
                    Available Series
                  </h3>
                  
                  <Accordion type="single" collapsible className="w-full">
                    {section.subsections?.map((sub) => (
                      <AccordionItem key={sub.id} value={`item-${sub.id}`} className="border-b-0">
                        <AccordionTrigger className="hover:no-underline py-2 text-sm text-muted-foreground hover:text-foreground">
                          {sub.name}
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="pl-4 pb-2">
                             <Link href={`/subsection/${sub.id}`}>
                               <Button size="sm" variant="outline" className="w-full justify-between group/btn hover:border-primary/50 hover:text-primary">
                                 View Tests
                                 <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                               </Button>
                             </Link>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </section>

      {/* Features / Trust Section */}
      <section className="py-12 border-t border-border">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex flex-col items-center text-center p-6 rounded-2xl bg-muted/30">
            <Clock className="w-10 h-10 text-primary mb-4" />
            <h3 className="font-bold text-lg mb-2">Real-time Simulation</h3>
            <p className="text-sm text-muted-foreground">Exact NTA pattern interface to make you exam ready.</p>
          </div>
          <div className="flex flex-col items-center text-center p-6 rounded-2xl bg-muted/30">
            <Trophy className="w-10 h-10 text-accent mb-4" />
            <h3 className="font-bold text-lg mb-2">All India Rank</h3>
            <p className="text-sm text-muted-foreground">Compete with thousands of students across the globe.</p>
          </div>
          <div className="flex flex-col items-center text-center p-6 rounded-2xl bg-muted/30">
            <Star className="w-10 h-10 text-blue-500 mb-4" />
            <h3 className="font-bold text-lg mb-2">Expert Curated</h3>
            <p className="text-sm text-muted-foreground">Questions designed by top faculties from Kota & Delhi.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
