import { useTest, useStartAttempt, useSubmitAnswer, useFinishAttempt } from "@/hooks/use-content";
import { useRoute } from "wouter";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, CheckCircle, Clock, AlertTriangle, Trophy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/use-auth";
import { redirectToLogin } from "@/lib/auth-utils";

export default function TestInterface() {
  const [, params] = useRoute("/test/:id");
  const testId = parseInt(params?.id || "0");
  const { data: test, isLoading: isLoadingTest } = useTest(testId);
  const { isAuthenticated, isLoading: isLoadingAuth } = useAuth();
  const { toast } = useToast();
  
  const startAttempt = useStartAttempt();
  const submitAnswer = useSubmitAnswer();
  const finishAttempt = useFinishAttempt();

  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(3 * 60 * 60); // 3 hours in seconds
  const [isFinished, setIsFinished] = useState(false);
  const [score, setScore] = useState<{score: number, total: number} | null>(null);

  // Auth Check
  if (!isLoadingAuth && !isAuthenticated) {
    redirectToLogin();
    return null;
  }

  // Start attempt on load
  useEffect(() => {
    if (testId && !attemptId && !isLoadingTest && test) {
      startAttempt.mutate(testId, {
        onSuccess: (data) => setAttemptId(data.attemptId),
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to start test session. Please try again.",
            variant: "destructive"
          });
        }
      });
    }
  }, [testId, isLoadingTest, test]);

  // Timer
  useEffect(() => {
    if (!attemptId || isFinished) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [attemptId, isFinished]);

  const handleOptionSelect = (value: string) => {
    if (!attemptId || !test?.questions) return;
    
    const questionId = test.questions[currentQuestionIndex].id;
    const selectedOption = parseInt(value);
    
    setAnswers(prev => ({ ...prev, [questionId]: selectedOption }));
    
    submitAnswer.mutate({
      attemptId,
      questionId,
      selectedOption
    });
  };

  const handleFinish = () => {
    if (!attemptId) return;
    setIsFinished(true);
    finishAttempt.mutate(attemptId, {
      onSuccess: (data) => setScore(data),
    });
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (isLoadingTest || !test || !attemptId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium">Preparing your exam environment...</p>
      </div>
    );
  }

  if (isFinished) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <Card className="max-w-md w-full p-8 text-center space-y-6 shadow-2xl">
          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <Trophy className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-display font-bold">Test Submitted!</h2>
          <p className="text-muted-foreground">
            You have successfully completed the test.
          </p>
          
          {score && (
            <div className="bg-muted/30 rounded-xl p-6 border border-border">
              <div className="text-sm text-muted-foreground uppercase tracking-wider font-bold mb-2">Your Score</div>
              <div className="text-5xl font-bold text-primary mb-1">{score.score}</div>
              <div className="text-sm text-muted-foreground">out of {score.total}</div>
            </div>
          )}

          <Button className="w-full" size="lg" onClick={() => window.location.href = '/'}>
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  const currentQuestion = test.questions?.[currentQuestionIndex];

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <header className="flex items-center justify-between p-4 bg-card border-b border-border rounded-t-xl">
        <div>
          <h1 className="font-bold text-lg truncate max-w-xs md:max-w-md">{test.name}</h1>
          <p className="text-xs text-muted-foreground">Question {currentQuestionIndex + 1} of {test.questions?.length || 0}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full font-mono font-bold ${timeLeft < 300 ? 'bg-red-100 text-red-600' : 'bg-primary/10 text-primary'}`}>
            <Clock className="w-4 h-4" />
            {formatTime(timeLeft)}
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">Finish Test</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will submit your answers and end the test. You cannot undo this action.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleFinish}>Submit Test</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </header>

      {/* Main Content Split */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-muted/10">
        {/* Left: Question Area */}
        <div className="flex-1 p-6 overflow-y-auto border-r border-border">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-sm">
                {currentQuestionIndex + 1}
              </span>
              <div className="flex-1">
                <p className="font-medium text-lg mb-4">Read the following question carefully:</p>
                {/* Mock Question Display - In real app, this might be text or processed image */}
                {currentQuestion?.imageUrl ? (
                   <div className="border-2 border-dashed border-border rounded-xl p-8 flex items-center justify-center bg-background min-h-[300px]">
                      {/* Using stock image placeholder since we don't have real PDFs */}
                      <div className="text-center space-y-2">
                        {/* scenic mountain landscape - placeholder for question */}
                        <img 
                          src="https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop&q=60" 
                          alt="Question Placeholder" 
                          className="max-h-[400px] rounded-lg shadow-sm mx-auto" 
                        />
                        <p className="text-xs text-muted-foreground mt-2">Question {currentQuestion.questionNumber} from PDF</p>
                      </div>
                   </div>
                ) : (
                  <div className="h-64 bg-muted/20 rounded-xl flex items-center justify-center">
                    <p className="text-muted-foreground">No image available for this question</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Answer Panel */}
        <div className="w-full md:w-80 lg:w-96 bg-card p-6 border-l border-border flex flex-col gap-6">
          <div className="space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">Select Answer</h3>
            
            <RadioGroup 
              value={answers[currentQuestion?.id || 0]?.toString()} 
              onValueChange={handleOptionSelect}
              className="grid gap-3"
            >
              {[1, 2, 3, 4].map((opt) => (
                <div key={opt} className="flex items-center space-x-2">
                  <RadioGroupItem value={opt.toString()} id={`opt-${opt}`} className="peer sr-only" />
                  <Label 
                    htmlFor={`opt-${opt}`}
                    className="flex-1 cursor-pointer p-4 rounded-xl border-2 border-muted hover:border-primary/50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all flex items-center gap-3 font-medium"
                  >
                    <div className="w-6 h-6 rounded-full border border-current flex items-center justify-center text-xs peer-data-[state=checked]:bg-primary peer-data-[state=checked]:text-primary-foreground">
                      {String.fromCharCode(64 + opt)}
                    </div>
                    Option {opt}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="mt-auto pt-6 border-t border-border">
             <div className="grid grid-cols-5 gap-2 mb-6">
               {test.questions?.map((q, idx) => (
                 <button
                   key={q.id}
                   onClick={() => setCurrentQuestionIndex(idx)}
                   className={`h-8 w-8 rounded-md text-xs font-medium transition-colors
                     ${currentQuestionIndex === idx ? 'ring-2 ring-offset-2 ring-primary' : ''}
                     ${answers[q.id] ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}
                   `}
                 >
                   {idx + 1}
                 </button>
               ))}
             </div>

             <div className="flex gap-3">
               <Button 
                 variant="outline" 
                 className="flex-1"
                 disabled={currentQuestionIndex === 0}
                 onClick={() => setCurrentQuestionIndex(p => p - 1)}
               >
                 Previous
               </Button>
               <Button 
                 className="flex-1"
                 disabled={currentQuestionIndex === (test.questions?.length || 0) - 1}
                 onClick={() => setCurrentQuestionIndex(p => p + 1)}
               >
                 Next
               </Button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrophyIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  )
}
