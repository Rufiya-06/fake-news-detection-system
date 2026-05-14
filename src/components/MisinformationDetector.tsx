import React, { useState } from 'react';
import { analyzeText, fetchRandomExamples } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Search, Shield, Zap } from 'lucide-react';

export const MisinformationDetector: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exampleIndex, setExampleIndex] = useState<number>(0);

  const handleAnalyze = async () => {
    if (!inputText.trim()) return;
    setIsAnalyzing(true);
    setResult(null);
    setError(null);
    try {
      const analysisResult = await analyzeText(inputText);
      setResult(analysisResult.result);
    } catch (err: unknown) {
      setError(
        typeof err === 'object' && err && 'message' in err
          ? String((err as any).message)
          : 'Analysis failed'
      );
      setResult(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearInput = () => {
    setInputText('');
  setResult(null);
    setError(null);
  };

  // Small animated reaction avatar: shows thumbs-up for true news, thumbs-down for fake news
  const ReactionAvatar: React.FC<{ verdict: string | null }> = ({ verdict }) => {
    const isTrue = verdict?.includes('True');
    const isFake = verdict?.includes('Fake');
    const baseClass = 'w-20 h-20 rounded-full bg-gradient-to-br flex items-center justify-center text-2xl';
    if (!verdict) return <div className="w-20 h-20" aria-hidden />;
    return (
      <div className={`animate-pop ${baseClass} ${isTrue ? 'from-green-200 to-green-400' : 'from-red-200 to-red-400'}`} aria-hidden>
        {isTrue ? (
          <svg className="w-10 h-10 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 12c0 1.1.9 2 2 2h3v7l7-9h4a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2h-6.31a1 1 0 0 0-.95.68L9.2 11H4a2 2 0 0 0-2 1z" fill="currentColor" />
          </svg>
        ) : (
          <svg className="w-10 h-10 text-white transform rotate-180" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 12c0 1.1.9 2 2 2h3v7l7-9h4a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2h-6.31a1 1 0 0 0-.95.68L9.2 11H4a2 2 0 0 0-2 1z" fill="currentColor" />
          </svg>
        )}
      </div>
    );
  };

  const loadExample = (example: string) => {
    setInputText(example);
    setResult(null);
    setError(null);
  };

  const examples = [
    "SHOCKING: Scientists discover this ONE WEIRD TRICK that doctors don't want you to know! Click to see what Big Pharma is hiding from you!",
    "According to a new peer-reviewed study published in Nature, researchers at Stanford University found that regular exercise can reduce the risk of cardiovascular disease by up to 30%. The study followed 50,000 participants over 10 years.",
    "BREAKING: Celebrity seen eating at local restaurant. You won't BELIEVE what happened next! This will change your life FOREVER!"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-accent/20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <Shield className="w-16 h-16 text-primary" />
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-trust rounded-full flex items-center justify-center">
                <Zap className="w-4 h-4 text-primary-foreground" />
              </div>
            </div>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-trust bg-clip-text text-transparent mb-4">
            MisinfoGuard
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Advanced AI-powered system for real-time detection of misinformation in news articles and social media posts
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-8">
          {/* Input Section */}
          <Card className="shadow-trust">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Analyze Content
              </CardTitle>
              </CardHeader>
            <CardContent className="space-y-6">
              <Textarea
                placeholder="Paste your news article, headline, or social media post here for analysis..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="min-h-[150px] text-base"
              />
              <div className="flex flex-wrap gap-2 justify-between items-center">
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const arr = await fetchRandomExamples(1);
                        if (arr.length > 0) {
                          const ex = arr[0];
                          setInputText(ex);
                        }
                      } catch (e) {
                        setError(typeof e === 'object' && e && 'message' in e ? String((e as any).message) : 'Failed to load example');
                      }
                    }}
                    className="transform transition duration-150 ease-in-out active:scale-95 hover:-translate-y-0.5"
                  >
                    Load Example
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearInput}
                    className="transform transition duration-150 ease-in-out active:scale-95 hover:-translate-y-0.5"
                  >
                    Clear
                  </Button>
                </div>
                <Button
                  onClick={handleAnalyze}
                  disabled={!inputText.trim() || isAnalyzing}
                  className="bg-gradient-trust hover:opacity-90 shadow-trust transform transition duration-150 ease-in-out active:scale-95 hover:-translate-y-0.5"
                >
                  {isAnalyzing ? (
                    <>
                      <svg className="animate-spin mr-2 h-4 w-4 text-primary-foreground" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                      </svg>
                      Analyzing...
                    </>
                  ) : (
                    'Analyze Content'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results Section */}
          {(result || isAnalyzing || error) && (
            <Card className="animate-slide-up shadow-trust mt-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {isAnalyzing ? (
                    <>
                      <div className="animate-pulse w-5 h-5 rounded-full bg-primary/50" />
                      Analysis in Progress...
                    </>
                  ) : error ? (
                    <span className="text-red-500">Error: {error}</span>
                  ) : (
                    <>Analysis Complete</>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isAnalyzing ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="animate-pulse w-20 h-8 bg-muted rounded-full" />
                      <div className="animate-pulse w-16 h-4 bg-muted rounded" />
                    </div>
                    <div className="animate-pulse w-full h-2 bg-muted rounded-full" />
                    <div className="animate-pulse w-3/4 h-4 bg-muted rounded" />
                  </div>
                ) : result && (
                  <div className="space-y-8">
                    <Card className="border-2 shadow-lg">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-3">
                          {result.includes("Fake News") ? (
                            <span className="text-red-500 font-bold">🚫</span>
                          ) : result.includes("True News") ? (
                            <span className="text-green-500 font-bold">✅</span>
                          ) : (
                            <span className="text-yellow-500 font-bold">⚠️</span>
                          )}
                          <span className="text-xl">Prediction</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-4">
                          <ReactionAvatar verdict={result} />
                          <div>
                            <span className={`text-lg font-semibold ${result.includes("Fake News") ? "text-red-500" : result.includes("True News") ? "text-green-500" : "text-yellow-500"}`}>
                              {result}
                            </span>
                            <p className="text-sm text-muted-foreground mt-1">LSTM model verdict</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};